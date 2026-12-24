import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { capacity, parseDraft } from "../lib/ornaments.ts";
import { openStore } from "../lib/store.ts";

const draft = { nickname: "보미", memo: "<b>메리 크리스마스</b>", shape: "heart", color: "gold" };

test("필수 입력, 길이 및 허용된 장식만 검증하고 메모는 텍스트로 유지한다", () => {
  for (const invalid of [
    { nickname: "   " }, { memo: "\n " }, { nickname: 2 }, { memo: [] },
    { nickname: "가".repeat(11) }, { memo: "나".repeat(81) },
    { shape: "toString" }, { color: "yellow" },
  ]) assert.equal(parseDraft({ ...draft, ...invalid }), null);
  assert.deepEqual(parseDraft({ ...draft, nickname: " 보미 ", id: 42 }), draft);
  const max = { ...draft, nickname: "가".repeat(10), memo: "나".repeat(80) };
  assert.deepEqual(parseDraft(max), max);
});

test("서로 다른 연결에서 등록한 장식이 재시작 후에도 중복 없이 남는다", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "tree-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const a = openStore(dir);
  const b = openStore(dir);
  const before = a.list(0).total;
  for (let i = 0; i < capacity; i++) a.add(draft);
  const last = b.add(draft);
  assert.deepEqual(a.list(0).items[0], last);
  a.close();
  b.close();
  const reopened = openStore(dir);
  const items = [...reopened.list(0).items, ...reopened.list(1).items];
  assert.equal(new Set(items.map(item => item.id)).size, before + capacity + 1);
  assert.equal(items[0].memo, draft.memo);
  reopened.close();
});
