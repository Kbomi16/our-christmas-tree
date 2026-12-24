"use client";

import { useState, type FormEvent } from "react";

export default function Login() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    const response = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    setSaving(false);
    if (!response.ok) {
      setError("비밀번호를 확인해 주세요.");
      return;
    }
    location.reload();
  }

  return (
    <main className="admin">
      <form className="panel" onSubmit={submit}>
        <h1>관리자 확인</h1>
        <label htmlFor="password">비밀번호</label>
        <input id="password" type="password" value={password} autoComplete="current-password"
          onChange={e => setPassword(e.target.value)} />
        {error && <p className="privacy" role="alert">{error}</p>}
        <button className="primary" disabled={!password || saving}>{saving ? "확인하고 있어요…" : "들어가기"}</button>
      </form>
    </main>
  );
}
