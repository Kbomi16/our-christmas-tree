import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { colors, type Decoration } from "../../lib/ornaments";

const gold = "#ffb420";
const cream = "#fff2cc";
export const tau = Math.PI * 2;

export function part(parent: T.Group, geometry: T.BufferGeometry, color: string, x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ color }));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

export function bead(parent: T.Group, r: number, color: string, x: number, y: number, z: number) {
  return part(parent, new T.SphereGeometry(r, r < 0.1 ? 10 : 24, r < 0.1 ? 8 : 18), color, x, y, z);
}

// Bake transforms and colours once so each collection renders in one draw call.
export function bake(group: T.Group, shininess: number, specular: number) {
  const parts: T.BufferGeometry[] = [];
  group.updateMatrixWorld(true);
  group.traverse(obj => {
    if (!(obj instanceof T.Mesh)) return;
    const geo = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry;
    geo.applyMatrix4(obj.matrixWorld);
    geo.deleteAttribute("uv");
    if (!geo.getAttribute("color")) {
      const count = geo.getAttribute("position").count;
      const values = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) obj.material.color.toArray(values, i * 3);
      geo.setAttribute("color", new T.BufferAttribute(values, 3));
    }
    parts.push(geo);
    obj.material.dispose();
  });
  return new T.Mesh(mergeGeometries(parts), new T.MeshPhongMaterial({
    vertexColors: true, shininess, specular,
  }));
}

export function star(parent: T.Group, size: number, color: string) {
  const outline = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const a = i * tau / 10;
    const r = size * (i % 2 ? 0.47 : 0.91);
    const x = Math.sin(a) * r, y = Math.cos(a) * r;
    if (i === 0) outline.moveTo(x, y);
    else outline.lineTo(x, y);
  }
  outline.closePath();
  const geo = new T.ExtrudeGeometry(outline, {
    depth: size * 0.15, bevelSegments: 5, bevelThickness: size * 0.15, bevelSize: size * 0.087,
  });
  const pos = geo.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i) - size * 0.075;
    const radial = Math.hypot(pos.getX(i), pos.getY(i)) / size;
    pos.setZ(i, z * (1.55 - radial));
  }
  geo.computeVertexNormals();
  return part(parent, geo, color);
}

function heart(parent: T.Group, color: string) {
  const shape = new T.Shape();
  shape.moveTo(0, -0.15);
  shape.bezierCurveTo(-0.39, 0.11, -0.11, 0.24, 0, 0.105);
  shape.bezierCurveTo(0.11, 0.24, 0.39, 0.11, 0, -0.15);
  const geo = new T.ExtrudeGeometry(shape, {
    depth: 0.02, bevelSize: 0.062, bevelThickness: 0.1, bevelSegments: 6,
  });
  part(parent, geo, color, 0, -0.024, -0.01);
}

function bow(parent: T.Group, y: number, size: number, color: string) {
  const ribbon = new T.Group();
  ribbon.position.y = y;
  ribbon.scale.setScalar(size);
  for (const sign of [-1, 1]) {
    const loop = part(ribbon, new T.TorusGeometry(0.15, 0.041, 8, 28), color, sign * 0.136, 0.099);
    loop.scale.set(1.18, 0.59, 1.6);
    loop.rotation.z = sign * 0.6;
  }
  bead(ribbon, 0.08, color, 0, 0.055, 0);
  parent.add(ribbon);
}

export function gift(parent: T.Group, color: string, ribbon: string, height: number) {
  function box(w: number, h: number, d: number, y: number, fill: string, radius = 0.025) {
    part(parent, new RoundedBoxGeometry(w, h, d, 2, radius), fill, 0, y, 0);
  }
  box(0.96, height, 0.96, 0, color, 0.055);
  box(1.02, 0.19, 1.02, height / 2 - 0.085, color, 0.04);
  box(0.17, height + 0.03, 1.035, 0.01, ribbon);
  box(1.035, height + 0.034, 0.17, 0.01, ribbon);
  bow(parent, height / 2 + 0.014, 1, ribbon);
}

export function ornament({ shape, color }: Decoration) {
  const model = new T.Group();
  const fill = colors[color].hex;
  let cap = 0.217;
  switch (shape) {
    case "ball":
      bead(model, 0.226, fill, 0, 0, 0);
      break;
    case "heart":
      heart(model, fill);
      cap = 0.169;
      break;
    case "star":
      star(model, 0.256, fill);
      cap = 0.25;
      break;
    case "bell": {
      const profile = [[0, 0.21], [0.09, 0.19], [0.15, 0.12], [0.16, -0.03],
        [0.185, -0.1], [0.23, -0.14], [0.23, -0.17], [0, -0.17]];
      part(model, new T.LatheGeometry(profile.map(([x,y]) => new T.Vector2(x,y)), 32), fill);
      bead(model, 0.066, gold, 0, -0.178, 0);
      part(model, new T.TorusGeometry(0.18, 0.014, 6, 28), cream, 0, -0.09).rotation.x = Math.PI / 2;
      break;
    }
    case "gift": {
      const present = new T.Group();
      gift(present, fill, color === "gold" ? "#ee394a" : cream, 0.9);
      present.scale.setScalar(0.37);
      present.rotation.y = -0.27;
      model.add(present);
      return model;
    }
    case "cane": {
      const path = new T.CatmullRomCurve3([
        new T.Vector3(-0.095, -0.28, 0), new T.Vector3(-0.095, 0.135, 0),
        new T.Vector3(-0.065, 0.215, 0), new T.Vector3(0.025, 0.245, 0),
        new T.Vector3(0.117, 0.205, 0), new T.Vector3(0.133, 0.11, 0),
      ]);
      for (let i = 0; i < 12; i++) {
        const segment = new T.CatmullRomCurve3(Array.from({ length: 6 }, (_, j) =>
          path.getPointAt((i + j / 5) / 12)));
        part(model, new T.TubeGeometry(segment, 6, 0.056, 12), i % 2 ? cream : fill);
      }
      for (const end of [0, 1]) bead(model, 0.056, end ? cream : fill, ...path.getPoint(end).toArray());
      model.rotation.z = -0.34;
      return model;
    }
  }
  part(model, new T.CylinderGeometry(0.058, 0.072, 0.067, 12), gold, 0, cap);
  part(model, new T.TorusGeometry(0.04, 0.012, 6, 16), gold, 0, cap + 0.059);
  return model;
}
