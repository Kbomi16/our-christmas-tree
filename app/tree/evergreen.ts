import * as T from "three";
import { bake, bead, gift, part, star, tau } from "./models";
import { capacity } from "../../lib/ornaments";

// Skirt height, radius, number of scallops and offset around the trunk.
const tiers = [
  { y: 4.02, r: 0.99, n: 7, offset: 0.1 },
  { y: 2.99, r: 1.4, n: 9, offset: 0.48 },
  { y: 1.94, r: 1.79, n: 11, offset: 0.08 },
  { y: 0.84, r: 2.18, n: 13, offset: 0.32 },
];

// Spread new ornaments around the tree, filling in between the first ones.
const slots = [
  [0,-29],[0,39],
  [1,-53],[1,-7],[1,41],
  [2,-62],[2,-21],[2,17],[2,49],
  [3,-68],[3,-32],[3,1],[3,35],[3,63],
  [0,157],[1,150],[1,203],[2,142],[2,177],[2,222],
  [3,137],[3,163],[3,191],[3,222],
  [2,0],[1,78],[3,-15],[0,-94],[2,-95],[3,52],
  [1,-112],[3,-50],[0,95],[2,103],[1,-31],[3,91],
  [2,200],[3,176],[1,111],[3,18],[2,-42],[3,-92],
  [0,-153],[1,16],[3,110],[2,36],[1,-80],[3,210],
  [1,125],[3,-125],
];

export function placement(id: number) {
  const index = (id - 1) % capacity;
  const [level, degrees] = slots[index];
  const tier = tiers[level];
  const angle = degrees * Math.PI / 180;
  const offset = index >= 24 ? (index % 2 ? -0.22 : 0.27) : 0.1 * Math.sin(index * 2.5);
  const radius = tier.r - 0.095 - offset * 0.48;
  const position = new T.Vector3(Math.sin(angle) * radius, tier.y + 0.53 + offset, Math.cos(angle) * radius);
  return { position, angle };
}

export function spot(item: { id: number; position?: { x: number; y: number; z: number } }) {
  if (!item.position) return placement(item.id);
  const position = new T.Vector3(item.position.x, item.position.y, item.position.z);
  return { position, angle: Math.atan2(position.x, position.z) };
}

function scallop(level: number, angle: number) {
  const { n, offset } = tiers[level];
  return 0.5 + 0.5 * Math.cos(angle * n + offset * 9);
}

function foliage(level: number) {
  const { y, r, n } = tiers[level];
  // Rounded underside, softly fluted edge, then a curved taper into the tier above.
  const rings = [
    [0.01,-0.04,0.32], [0.58,-0.075,0.44], [0.81,-0.07,0.56],
    [0.92,-0.045,0.64], [0.974,0,0.82], [0.99,0.06,0.99], [0.982,0.13,1.05],
    ...Array.from({ length: 26 }, (_, i) => {
      const t = (i + 1) / 26;
      const ratio = level ? 1 - (0.92 / r) * t * (1.2 - 0.2 * t) : (1 - t) ** 1.23;
      const brightness = level ? 1.07 - 0.78 * T.MathUtils.smoothstep(t, 0.29, 0.64) : 1.08;
      return [0.982 * ratio, 0.13 + t * (level ? 1.55 : 1.78), brightness];
    }),
  ];
  const segments = n * 16;
  const geo = new T.BufferGeometry();
  const points = [], rgb = [], indices = [];
  const green = new T.Color(["#29985b", "#198951", "#14804c", "#10774a"][level]);
  for (const [j, [width, height, light]] of rings.entries()) {
    for (let i = 0; i < segments; i++) {
      const a = i / segments * tau;
      const wave = scallop(level, a);
      const strength = Math.max(0, 1 - height / 1.5);
      const radius = width * r + (wave - 0.55) * 0.108 * strength * width;
      const dy = (0.55 - wave) * 0.205 * strength ** 3 * width;
      points.push(Math.sin(a) * radius, y + height + dy, Math.cos(a) * radius);
      const shade = light * (1 - 0.28 * (1 - wave) * strength);
      rgb.push(green.r * shade, green.g * shade, green.b * shade);
      if (j === 0) continue;
      const start = (j - 1) * segments;
      const u = start + i, v = start + (i + 1) % segments;
      indices.push(u, v, u + segments, v, v + segments, u + segments);
    }
  }
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function garland(level: number, bulbs: T.Vector3[], group: T.Group, lamps: T.Group) {
  const { y, r, n, offset } = tiers[level];
  const path: T.Vector3[] = [];
  for (let i = 0; i < 180; i++) {
    const a = i / 180 * tau;
    const dy = 0.24 + 0.14 * Math.sin(a * 3 + level * 2) + 0.07 * Math.sin(a + offset);
    const radius = r - dy * 0.53 + 0.1 + 0.086 * (scallop(level, a) - 0.5);
    path.push(new T.Vector3(Math.sin(a) * radius, y + dy, Math.cos(a) * radius));
  }
  const curve = new T.CatmullRomCurve3(path, true);
  part(group, new T.TubeGeometry(curve, 180, 0.014, 5, true), "#f7bd50");
  for (let i = 0; i < n * 3; i++) {
    const pos = curve.getPointAt(i / (n * 3));
    bulbs.push(pos);
    lamps.add(bead(new T.Group(), 0.044, "#fff7ba", ...pos.toArray()));
  }
  for (let i = 0; i < n * 2; i++) {
    const angle = (i + 0.4) * tau / (n * 2) + offset;
    const height = 0.76 + Math.sin(i * 17.2) * 0.15;
    const radius = r - height * 0.61 + 0.055;
    const pos = new T.Vector3(Math.sin(angle) * radius, y + height, Math.cos(angle) * radius);
    if (i % 3 === 0) bulbs.push(pos);
    lamps.add(bead(new T.Group(), i % 3 === 0 ? 0.032 : 0.047, i % 2 ? "#ffcc49" : "#fff0ca", ...pos.toArray()));
  }
  if (!level) {
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * tau;
      const dy = 1.16 + 0.12 * Math.sin(a * 2);
      const radius = 0.41 - (dy - 1.16) * 0.58;
      const pos = new T.Vector3(Math.sin(a) * radius, y + dy, Math.cos(a) * radius);
      if (i % 2 === 0) bulbs.push(pos);
      lamps.add(bead(new T.Group(), 0.039, "#ffc348", ...pos.toArray()));
    }
  }
}

function illumination(bulbs: T.Vector3[]) {
  const geo = new T.BufferGeometry().setFromPoints(bulbs);
  const material = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, scale: { value: 1 }, lights: { value: 0 } },
    vertexShader: `
      uniform float time, scale, lights;
      varying float intensity;
      void main() {
        intensity = 0.83 + 0.17 * sin(time * 2.3 + position.x * 23.0 + position.y * 2.0);
        gl_PointSize = scale * intensity * lights;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        gl_Position.z -= .0021;
      }`,
    fragmentShader: `
      uniform float lights;
      varying float intensity;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float glow = max(0., 1. - d * 2.);
        float halo = glow * glow * intensity * .85;
        float core = 1. - smoothstep(.05, .103, d);
        vec3 color = vec3(1., .52, .09) * halo + vec3(1., .95, .64) * core;
        gl_FragColor = vec4(color * lights, min(1., core + halo * .45) * lights);
      }`,
    premultipliedAlpha: true, transparent: true, depthWrite: false,
  });
  return new T.Points(geo, material);
}

function softShadow() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "#522207a6");
  gradient.addColorStop(0.55, "#61290753");
  gradient.addColorStop(1, "#70330000");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(canvas);
}

export function evergreen() {
  const tree = new T.Group();
  const leaves = new T.Group(), trim = new T.Group(), lamps = new T.Group();
  const bulbs: T.Vector3[] = [];
  const lit = new T.Color();
  const dim = new T.Color("#3a3328");
  tiers.forEach((_, i) => {
    part(leaves, foliage(i), "#fff");
    garland(i, bulbs, trim, lamps);
  });
  lamps.traverse(obj => {
    if (obj instanceof T.Mesh) obj.userData.lit = obj.material.color.clone();
  });
  part(leaves, new T.CylinderGeometry(0.31, 0.35, 1.3, 24), "#784127", 0, 0.66);
  const topper = star(trim, 0.53, "#ffbd22");
  topper.position.y = 6.07;
  topper.rotation.set(-0.07, -0.16, 0.1);
  part(trim, new T.CylinderGeometry(0.038, 0.079, 0.35), "#ffc642", 0, 5.7);
  const glow = illumination(bulbs);
  const pine = bake(leaves, 16, 0x16231a);
  tree.add(pine, bake(trim, 42, 0xc5a87b), lamps, glow);
  function setLights(amount: number) {
    glow.material.uniforms.lights.value = amount;
    lamps.traverse(obj => {
      if (!(obj instanceof T.Mesh)) return;
      lit.copy(obj.userData.lit as T.Color);
      obj.material.color.copy(dim).lerp(lit, amount);
    });
  }
  setLights(0);
  const original = pine.geometry.getAttribute("color").array.slice();
  // Bake contact shadows into the needles only when an ornament changes.
  function shadeLeaves(spots: T.Vector3[]) {
    const vertices = pine.geometry.getAttribute("position");
    const colors = pine.geometry.getAttribute("color");
    const point = new T.Vector3();
    for (let i = 0; i < vertices.count; i++) {
      point.fromBufferAttribute(vertices, i);
      let shade = 1;
      for (const pos of spots) {
        if (Math.abs(pos.y - point.y) > 0.52) continue;
        const d = point.distanceToSquared(pos);
        if (d < 0.27) shade *= 0.34 + 0.66 * T.MathUtils.smoothstep(d, 0.018, 0.27);
      }
      colors.setXYZ(i, original[i*3] * shade, original[i*3+1] * shade, original[i*3+2] * shade);
    }
    colors.needsUpdate = true;
  }

  const base = new T.Group();
  const presents = new T.Group();
  const texture = softShadow();
  function shadow(x: number, z: number, width: number, depth: number, opacity: number) {
    const shade = new T.Mesh(new T.PlaneGeometry(width, depth), new T.MeshBasicMaterial({
      map: texture, transparent: true, opacity, depthWrite: false,
    }));
    shade.rotation.x = -Math.PI / 2;
    shade.position.set(x, 0, z);
    base.add(shade);
  }
  shadow(0, 0, 6.6, 6.8, 0.48);
  shadow(0, 0, 3.5, 3.5, 0.6);
  function parcel(x: number, z: number, size: number, h: number, angle: number, color: string, ribbon: string) {
    const box = new T.Group();
    gift(box, color, ribbon, h);
    box.position.set(x, h * size / 2, z);
    box.rotation.y = angle;
    box.scale.setScalar(size);
    presents.add(box);
    shadow(x, z, size * 2.15, size * 2.15, 0.65);
  }
  parcel(-2.15, 0.72, 0.86, 1.14, 0.38, "#ef404d", "#ffe4ae");
  parcel(-1.46, 1.61, 0.72, 0.81, -0.37, "#ff9eae", "#fff4de");
  parcel(2.13, 0.45, 0.79, 1.09, -0.38, "#ffbd39", "#e94741");
  parcel(1.46, 1.44, 0.89, 0.78, 0.36, "#81b9fb", "#fff2d4");
  base.add(bake(presents, 28, 0x594337));
  return { tree, base, glow, texture, shadeLeaves, setLights };
}
