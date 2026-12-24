import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { capacity, parseDraft } from "../lib/ornaments.ts";

const draft = { nickname: "보미", memo: "<b>메리 크리스마스</b>", shape: "heart", color: "gold" };
const schema = readFileSync(new URL("../supabase/schema.sql", import.meta.url), "utf8");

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

test("한 트리에는 장식을 최대 50개까지 보여 준다", () => {
  assert.equal(capacity, 50);
});

test("데이터베이스도 읽기와 등록만 허용하고 닉네임과 메모 길이를 제한한다", () => {
  assert.match(schema, /enable row level security/);
  assert.match(schema, /for select/);
  assert.match(schema, /for insert/);
  assert.doesNotMatch(schema, /for update/);
  assert.doesNotMatch(schema, /for delete/);
  assert.match(schema, /char_length\(nickname\) between 1 and 10/);
  assert.match(schema, /char_length\(memo\) between 1 and 80/);
  assert.match(schema, /grant insert on table public\.ornaments to anon, authenticated/);
  assert.match(schema, /grant select \(id, shape, color, nickname, memo, pos_x, pos_y, pos_z, created_at\)/);
  assert.match(schema, /visitor_id/);
  assert.match(schema, /ornaments_visitor_id_key/);
  assert.doesNotMatch(schema, /grant select, insert on table public\.ornaments/);
  assert.doesNotMatch(schema, /insert into public\.ornaments/);
  assert.doesNotMatch(schema, /루돌프/);
});

test("관리자 비밀번호는 예시 파일에 값 없이 이름만 적는다", () => {
  const example = readFileSync(new URL("../.env.example", import.meta.url), "utf8");
  assert.match(example, /^ADMIN_PASSWORD=$/m);
});
