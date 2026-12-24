"use client";

import { useEffect, useState } from "react";
import { listOrnaments } from "../../lib/tree";
import Tree from "../tree/Tree";
import Winter from "../Winter";
import type { Ornament } from "../../lib/ornaments";

export default function Preview() {
  const [on, setOn] = useState(false);
  const [items, setItems] = useState<Ornament[]>([]);

  useEffect(() => {
    if (!on) return;
    let active = true;
    listOrnaments(0).then(page => { if (active) setItems(page.items); }).catch(() => {});
    return () => { active = false; };
  }, [on]);

  if (!on) {
    return <button className="primary" onClick={() => setOn(true)}>50개 연출 미리보기</button>;
  }

  return (
    <section className="admin-preview">
      <Winter festive />
      <p className="cheer" role="status">장식 50개가 모였어요!</p>
      <div className="admin-tree">
        <Tree view={{ items, preview: false, festive: true, snap: true }} onOpen={() => {}} />
      </div>
      <div className="admin-preview-bar">
        <button className="secondary" onClick={() => setOn(false)}>미리보기 끄기</button>
      </div>
    </section>
  );
}
