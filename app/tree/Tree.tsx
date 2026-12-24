"use client";

import { forwardRef, useEffect, useEffectEvent, useImperativeHandle, useRef, useState } from "react";
import type { createScene, TreeView } from "./scene";
import { shapes } from "../../lib/ornaments";
import OrnamentIcon from "../OrnamentIcon";

export type TreeHandle = {
  capture: () => HTMLCanvasElement | null;
};

const Tree = forwardRef<TreeHandle, { view: TreeView; onOpen: (id: number) => void }>(function Tree({ view, onOpen }, ref) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const marker = useRef<HTMLDivElement>(null);
  const poster = useRef<HTMLDivElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const scene = useRef<ReturnType<typeof createScene> | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "poster" | "fallback">("loading");
  const select = useEffectEvent(onOpen);

  useImperativeHandle(ref, () => ({
    capture: () => scene.current?.capture() ?? canvas.current,
  }));

  useEffect(() => {
    let cancelled = false;
    import("./scene").then(({ createScene }) => {
      if (cancelled) return;
      scene.current = createScene(canvas.current!, marker.current!, poster.current!, labels.current!, id => select(id));
      setStatus(scene.current.webgl ? "ready" : "poster");
    }).catch(() => {
      if (!cancelled) setStatus("fallback");
    });
    return () => {
      cancelled = true;
      scene.current?.destroy();
      scene.current = null;
    };
  }, []);

  useEffect(() => scene.current?.update(view), [view, status]);

  return (
    <div className="scene">
      <div ref={poster} hidden={status === "ready"} aria-hidden className="poster">
        {status === "poster" && view.items.map(item => <OrnamentIcon key={item.id} {...item} />)}
      </div>
      <canvas ref={canvas} tabIndex={0}
        aria-label="3D 크리스마스 트리. 드래그 또는 좌우 방향키로 돌리고, 두 손가락이나 더하기와 빼기 키로 확대하고 축소해 보세요."
        onPointerDown={event => event.currentTarget.classList.remove("keyboard-focus")}
        onKeyDown={event => event.currentTarget.classList.add("keyboard-focus")} />
      <div ref={marker} hidden className="marker" />
      <div ref={labels} className="nicks" hidden={!view.names || view.preview} aria-hidden />
      {status === "loading" && <div className="loading sr-only" role="status">트리를 불러오고 있어요</div>}
      {!view.preview && (
        <div className={status === "fallback" ? "fallback" : "sr-only"}>
          {status === "fallback" && <p>이 기기는 3D를 지원하지 않아 장식을 목록으로 보여드려요.</p>}
          {view.items.map(item => (
            <button key={item.id} onClick={() => onOpen(item.id)}>{item.nickname}님의 {shapes[item.shape]} 장식</button>
          ))}
        </div>
      )}
    </div>
  );
});

export default Tree;
