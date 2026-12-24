"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { createScene, TreeView } from "./scene";
import { shapes } from "../../lib/ornaments";

export default function Tree({ view, onOpen }: { view: TreeView; onOpen: (id: number) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const marker = useRef<HTMLDivElement>(null);
  const scene = useRef<ReturnType<typeof createScene> | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "fallback">("loading");
  const latest = useEffectEvent(() => view);
  const select = useEffectEvent(onOpen);

  useEffect(() => {
    let cancelled = false;
    import("./scene").then(({ createScene }) => {
      if (cancelled) return;
      scene.current = createScene(canvas.current!, marker.current!, id => select(id));
      scene.current.update(latest());
      setStatus("ready");
    }).catch(() => {
      if (!cancelled) setStatus("fallback");
    });
    return () => {
      cancelled = true;
      scene.current?.destroy();
      scene.current = null;
    };
  }, []);

  useEffect(() => scene.current?.update(view), [view]);

  return (
    <div className="scene">
      <canvas ref={canvas} tabIndex={0} aria-label="3D 크리스마스 트리. 드래그 또는 좌우 방향키로 돌리고, 두 손가락이나 더하기와 빼기 키로 확대하고 축소해 보세요." />
      <div ref={marker} hidden className="marker" />
      {status === "loading" && <div className="loading" role="status">트리를 불러오고 있어요</div>}
      {!view.preview && (
        <div className={status === "fallback" ? "fallback" : "sr-only focus-within:not-sr-only focus-within:fallback"}>
          {status === "fallback" && <p>이 기기는 3D를 지원하지 않아 장식을 목록으로 보여드려요.</p>}
          {view.items.map(item => (
            <button key={item.id} onClick={() => onOpen(item.id)}>{item.nickname}님의 {shapes[item.shape]} 장식</button>
          ))}
        </div>
      )}
    </div>
  );
}
