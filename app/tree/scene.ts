import * as T from "three";
import type { Ornament } from "../../lib/ornaments";
import { evergreen, spot } from "./evergreen";
import { bake, ornament } from "./models";

export type TreeView = {
  items: Ornament[];
  focusId?: number;
  preview: boolean;
  festive?: boolean;
  names?: boolean;
  snap?: boolean;
};

function disposeMesh(mesh: T.Mesh | T.Points) {
  mesh.geometry.dispose();
  const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  materials.forEach(material => material.dispose());
}

export function createScene(
  canvas: HTMLCanvasElement, marker: HTMLElement, poster: HTMLElement, labels: HTMLElement, onOpen: (id: number) => void,
) {
  const context = canvas.getContext("webgl2", { antialias: true, alpha: true, preserveDrawingBuffer: true });
  const renderer = context && new T.WebGLRenderer({ canvas, context, alpha: true, preserveDrawingBuffer: true });
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-4, 4, 4, -4, 0.1, 50);
  const model = renderer && evergreen();
  const tree = model?.tree ?? new T.Group();
  const key = new T.DirectionalLight(0xfff3dd, 2.28);
  key.position.set(-4, 8, 5);
  const rim = new T.DirectionalLight(0xffe7b9, 2.5);
  rim.position.set(4, 4, -3);
  const hemi = new T.HemisphereLight(0xfffaff, 0xffdfd7, 1.4);
  if (model) scene.add(tree, model.base, hemi, key, rim);
  let glow = 0, targetGlow = 0;

  let groupKey = "";
  let decorations: T.Mesh | undefined, sample: T.Mesh | undefined;
  let spots: { id: number; nickname: string; position: T.Vector3 }[] = [];
  let showNames = false;
  let focused: number | undefined;
  let isPreview = false;
  let width = 1, height = 1, span = 7;
  let angle = 0, targetAngle = 0, tilt = 0.145, targetTilt = tilt;
  let zoom = 1, targetZoom = 1, center = 3.12, targetCenter = center;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const observer = new ResizeObserver(() => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    renderer?.setPixelRatio(Math.min(window.devicePixelRatio, 2, 1500 / Math.max(width, height)));
    renderer?.setSize(width, height, false);
    span = Math.max(7.35, 6.3 * height / width);
    camera.top = span / 2;
    camera.bottom = -camera.top;
    camera.right = camera.top * width / height;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    invalidate();
  });
  observer.observe(canvas);

  function project(position: T.Vector3) {
    const world = tree.localToWorld(position.clone());
    if (world.z < -0.08) return null;
    const p = world.project(camera);
    return { x: (p.x + 1) * width / 2, y: (1 - p.y) * height / 2 };
  }
  function hit(x: number, y: number) {
    if (isPreview) return;
    const rect = canvas.getBoundingClientRect();
    let nearest = Math.max(20, 0.295 * zoom * height / span);
    let id: number | undefined;
    for (const spot of spots) {
      const p = project(spot.position);
      if (!p) continue;
      const d = Math.hypot(x - rect.left - p.x, y - rect.top - p.y);
      if (d < nearest) {
        id = spot.id;
        nearest = d;
      }
    }
    return id;
  }

  function placeLabels() {
    labels.replaceChildren();
    labels.hidden = !showNames;
    if (!showNames) return;
    const placed: { x: number; y: number; w: number; h: number }[] = [];
    const visible = spots.flatMap(item => {
      const point = project(item.position);
      return point ? [{ ...item, ...point }] : [];
    }).sort((a, b) => a.y - b.y);
    for (const item of visible) {
      const tag = document.createElement("span");
      tag.className = "nick";
      tag.textContent = item.nickname;
      labels.append(tag);
      const w = tag.offsetWidth;
      const h = tag.offsetHeight;
      const x = item.x;
      let y = item.y - 16;
      let step = 0;
      const hits = () => placed.some(box => Math.abs(box.x - x) < (box.w + w) / 2 + 4 && Math.abs(box.y - y) < (box.h + h) / 2 + 3);
      while (hits() && step < 5) {
        y -= h + 3;
        step += 1;
      }
      if (hits() || y < 8 || x < 8 || x > width - 8) {
        tag.remove();
        continue;
      }
      tag.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
      placed.push({ x, y, w, h });
    }
  }

  // Without WebGL, project the same interactive points onto a still of the bare model.
  function projectPoster() {
    camera.updateMatrixWorld();
    const unit = zoom * height / span;
    poster.style.backgroundSize = `${6.3 * unit}px ${7.35 * unit}px`;
    poster.style.backgroundPosition = `center calc(50% + ${(center - 3.12) * unit * Math.cos(tilt)}px)`;
    spots.forEach(({ position }, i) => {
      const icon = poster.children[i] as SVGElement | undefined;
      if (!icon) return;
      const p = project(position);
      icon.style.display = p ? "block" : "none";
      if (p) {
        icon.style.width = `${0.72 * unit}px`;
        icon.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -60%)`;
      }
    });
  }
  let frame = 0, lastTime = 0, dirty = true;
  function invalidate() {
    dirty = true;
    if (!frame) frame = requestAnimationFrame(render);
  }
  function render(time: number) {
    frame = 0;
    const moving = Math.abs(angle - targetAngle) + Math.abs(zoom - targetZoom) +
      Math.abs(tilt - targetTilt) + Math.abs(center - targetCenter) + Math.abs(glow - targetGlow) > 0.0005;
    if (!document.hidden && width && height && (moving || dirty || time - lastTime > 65)) {
      const ease = reduceMotion ? 1 : 1 - Math.exp(-Math.min(50, time - lastTime) * (pointers.size ? 0.038 : 0.014));
      angle += (targetAngle - angle) * ease;
      zoom += (targetZoom - zoom) * ease;
      tilt += (targetTilt - tilt) * ease;
      center += (targetCenter - center) * ease;
      glow += (targetGlow - glow) * (reduceMotion ? 1 : 0.045);
      key.intensity = 2.28 + glow * 0.7;
      rim.intensity = 2.5 + glow * 1.1;
      hemi.intensity = 1.4 + glow * 0.35;
      tree.rotation.y = angle;
      camera.position.set(0, center + 14 * Math.sin(tilt), 14 * Math.cos(tilt));
      camera.lookAt(0, center, 0);
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
      if (renderer && model) {
        model.glow.material.uniforms.time.value = reduceMotion ? 0 : time / 1000;
        model.glow.material.uniforms.scale.value = (0.56 + glow * 0.28) * zoom * canvas.height / span;
        model.setLights(glow);
        renderer.render(scene, camera);
      } else projectPoster();
      placeLabels();
      const focus = spots.find(s => s.id === focused);
      const p = focus && project(focus.position);
      marker.hidden = !p;
      if (p) {
        marker.style.left = `${p.x}px`;
        marker.style.top = `${p.y}px`;
        marker.style.width = `${Math.max(40, 0.78 * zoom * height / span)}px`;
      }
      lastTime = time;
      dirty = false;
    }
    if (moving || (renderer && !reduceMotion)) frame = requestAnimationFrame(render);
  }

  function decorate(items: Ornament[]) {
    const group = new T.Group();
    for (const item of items) {
      const { angle, position } = spot(item);
      const model = ornament(item);
      model.position.copy(position);
      model.rotation.y += angle - 0.23 * Math.sin(2 * angle);
      if (item.shape !== "cane") model.rotation.z = Math.sin(item.id * 4) * 0.14;
      group.add(model);
    }
    const mesh = bake(group, 52, 0xc3b7ae);
    tree.add(mesh);
    return mesh;
  }
  function update(view: TreeView) {
    targetGlow = view.festive ? 1 : 0;
    if (view.snap) glow = targetGlow;
    showNames = Boolean(view.names) && !view.preview;
    const items = view.preview ? view.items.slice(1) : view.items;
    const nextKey = items.map(item => item.id).join(",");
    if (renderer && nextKey !== groupKey) {
      if (decorations) {
        tree.remove(decorations);
        disposeMesh(decorations);
      }
      groupKey = nextKey;
      decorations = items.length ? decorate(items) : undefined;
    }
    if (sample) {
      tree.remove(sample);
      disposeMesh(sample);
    }
    sample = renderer && view.preview ? decorate([view.items[0]]) : undefined;
    if (spots[0]?.id !== view.items[0]?.id || spots.length !== view.items.length) {
      spots = view.items.map(item => ({ id: item.id, nickname: item.nickname, position: spot(item).position }));
      model?.shadeLeaves(spots.map(spot => spot.position));
    }
    if (view.preview || view.focusId !== focused || view.preview !== isPreview) {
      focused = view.focusId;
      isPreview = view.preview;
      const focusedItem = view.items.find(item => item.id === focused);
      const focus = focusedItem && spot(focusedItem);
      if (focus) {
        const delta = -focus.angle - angle;
        targetAngle = angle + Math.atan2(Math.sin(delta), Math.cos(delta));
      }
      targetZoom = isPreview ? 1.75 : 1;
      targetCenter = isPreview && focus ? focus.position.y - focus.position.length() * 0.06 : 3.12;
      targetTilt = 0.145;
    }
    invalidate();
  }

  const pointers = new Map<number, T.Vector2>();
  let start = new T.Vector2(), dragged = false;
  function distance() {
    const [a, b] = pointers.values();
    return Math.max(1, a.distanceTo(b));
  }
  function magnify(factor: number) {
    targetZoom = T.MathUtils.clamp(targetZoom * factor, 0.8, 2.65);
    if (targetZoom <= 1) targetCenter = 3.12;
    invalidate();
  }
  const controller = new AbortController();
  const options = { signal: controller.signal };
  canvas.addEventListener("pointerdown", e => {
    if (e.button !== 0 || pointers.size >= 2) return;
    canvas.setPointerCapture(e.pointerId);
    const point = new T.Vector2(e.clientX, e.clientY);
    pointers.set(e.pointerId, point);
    start = point.clone();
    dragged = pointers.size > 1;
  }, options);
  canvas.addEventListener("pointermove", e => {
    const previous = pointers.get(e.pointerId);
    if (!previous) {
      canvas.style.cursor = hit(e.clientX, e.clientY) ? "pointer" : "grab";
      return;
    }
    const next = new T.Vector2(e.clientX, e.clientY);
    if (!dragged && next.distanceTo(start) < 7) return;
    dragged = true;
    canvas.style.cursor = "grabbing";
    if (pointers.size === 2) {
      const old = distance();
      pointers.set(e.pointerId, next);
      magnify(distance() / old);
    } else {
      targetAngle += (next.x - previous.x) * 5 / width;
      const dy = (next.y - previous.y) / height;
      if (zoom > 1.12) targetCenter = T.MathUtils.clamp(targetCenter + dy * span / zoom, 1, 5.6);
      else if (renderer) targetTilt = T.MathUtils.clamp(targetTilt + dy, -0.08, 0.48);
      pointers.set(e.pointerId, next);
    }
    invalidate();
  }, options);
  canvas.addEventListener("pointerup", e => {
    if (!pointers.delete(e.pointerId)) return;
    canvas.style.cursor = "grab";
    if (!dragged && start.distanceTo(new T.Vector2(e.clientX, e.clientY)) < 7) {
      const id = hit(e.clientX, e.clientY);
      if (id) onOpen(id);
    }
  }, options);
  canvas.addEventListener("lostpointercapture", e => {
    pointers.delete(e.pointerId);
  }, options);
  canvas.addEventListener("wheel", e => {
    e.preventDefault();
    magnify(Math.exp(-e.deltaY * 0.0016));
  }, { ...options, passive: false });
  canvas.addEventListener("keydown", e => {
    if (e.key === "ArrowRight") targetAngle += 0.38;
    else if (e.key === "ArrowLeft") targetAngle -= 0.38;
    else if (e.key === "+" || e.key === "=") magnify(1.15);
    else if (e.key === "-") magnify(1 / 1.15);
    else return;
    e.preventDefault();
    invalidate();
  }, options);
  return {
    update,
    webgl: !!renderer,
    capture() {
      if (renderer && model) renderer.render(scene, camera);
      return canvas;
    },
    destroy() {
      controller.abort();
      observer.disconnect();
      cancelAnimationFrame(frame);
      scene.traverse(obj => {
        if (obj instanceof T.Mesh || obj instanceof T.Points) disposeMesh(obj);
      });
      model?.texture.dispose();
      renderer?.dispose();
    },
  };
}
