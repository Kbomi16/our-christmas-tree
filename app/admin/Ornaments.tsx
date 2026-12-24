"use client";

import { useState } from "react";
import { colors, shapes, type Color, type Shape } from "../../lib/ornaments";

export type AdminOrnament = {
  id: number;
  nickname: string;
  memo: string;
  shape: string;
  color: string;
  created_at: string;
  deleted_at: string | null;
};

const formatDate = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul", month: "long", day: "numeric", hour: "numeric", minute: "2-digit",
});

export default function Ornaments({ items }: { items: AdminOrnament[] }) {
  const [rows, setRows] = useState(items);
  const [busy, setBusy] = useState<number>();
  const [error, setError] = useState("");

  async function change(id: number, action: "delete" | "restore") {
    if (action === "delete" && !window.confirm("이 장식을 삭제할까요? 트리와 목록에서 바로 숨겨집니다.")) return;
    setBusy(id);
    setError("");
    const response = await fetch("/api/admin/ornaments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action }),
    });
    const payload = await response.json().catch(() => null) as { deletedAt?: string | null; error?: string } | null;
    setBusy(undefined);
    if (!response.ok) {
      setError(payload?.error || "장식을 바꾸지 못했어요.");
      return;
    }
    setRows(prev => prev.map(item => item.id === id ? { ...item, deleted_at: payload?.deletedAt ?? null } : item));
  }

  return (
    <>
      {error && <p className="privacy" role="alert">{error}</p>}
      <ol className="admin-list">
        {rows.map(item => (
          <li key={item.id} className={item.deleted_at ? "deleted" : undefined}>
            <strong>{item.nickname}</strong>
            <span>{colors[item.color as Color].name} {shapes[item.shape as Shape]}</span>
            {item.deleted_at && <span className="admin-flag">삭제됨 · {formatDate.format(Date.parse(item.deleted_at))} (KST)</span>}
            <p>{item.memo}</p>
            <time dateTime={item.created_at}>{formatDate.format(Date.parse(item.created_at))} (KST)</time>
            {item.deleted_at
              ? <button className="secondary" disabled={busy === item.id} onClick={() => change(item.id, "restore")}>복구</button>
              : <button className="secondary" disabled={busy === item.id} onClick={() => change(item.id, "delete")}>삭제</button>}
          </li>
        ))}
      </ol>
    </>
  );
}
