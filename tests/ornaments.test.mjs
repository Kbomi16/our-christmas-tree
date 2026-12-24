import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { capacity, parseDraft } from "../lib/ornaments.ts";
import { hashEditSecret, newEditSecret, secretsMatch } from "../lib/edit-secret.ts";

const draft = { nickname: "보미", memo: "<b>메리 크리스마스</b>", shape: "heart", color: "gold" };
const schema = readFileSync(new URL("../supabase/schema.sql", import.meta.url), "utf8");
const edit = readFileSync(new URL("../supabase/edit.sql", import.meta.url), "utf8");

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

test("데이터베이스는 공개 읽기만 허용하고 수정 비밀 해시와 소프트 삭제를 둔다", () => {
  for (const sql of [schema, edit]) {
    assert.match(sql, /enable row level security/);
    assert.match(sql, /for select/);
    assert.match(sql, /deleted_at is null/);
    assert.match(sql, /edit_secret_hash/);
    assert.match(sql, /grant select \(id, shape, color, nickname, memo, pos_x, pos_y, pos_z, created_at\)/);
    assert.doesNotMatch(sql, /grant insert on table public\.ornaments to anon, authenticated/);
    assert.doesNotMatch(sql, /grant select, insert on table public\.ornaments/);
    assert.doesNotMatch(sql, /for delete/);
    assert.doesNotMatch(sql, /insert into public\.ornaments/);
    assert.doesNotMatch(sql, /루돌프/);
  }
  assert.match(schema, /char_length\(nickname\) between 1 and 10/);
  assert.match(schema, /char_length\(memo\) between 1 and 80/);
  assert.match(schema, /visitor_id/);
  assert.match(schema, /ornaments_visitor_id_key/);
  assert.match(schema, /browser_key/);
  assert.match(edit, /add column if not exists deleted_at/);
});

test("홈 화면 설치에 필요한 매니페스트와 서비스 워커를 둔다", () => {
  const manifest = readFileSync(new URL("../app/manifest.ts", import.meta.url), "utf8");
  const worker = readFileSync(new URL("../public/sw.js", import.meta.url), "utf8");
  assert.match(manifest, /display: "standalone"/);
  assert.match(manifest, /\/icon-192\.png/);
  assert.match(manifest, /\/icon-512\.png/);
  assert.match(worker, /addEventListener\("fetch"/);
  assert.match(worker, /request\.mode === "navigate"/);
});

test("관리자 비밀번호와 서버 비밀 키는 예시 파일에 값 없이 이름만 적는다", () => {
  const example = readFileSync(new URL("../.env.example", import.meta.url), "utf8");
  assert.match(example, /^ADMIN_PASSWORD=$/m);
  assert.match(example, /^SUPABASE_SECRET_KEY=$/m);
  assert.match(example, /^SUPABASE_SERVICE_ROLE_KEY=$/m);
  assert.doesNotMatch(example, /NEXT_PUBLIC_SUPABASE_SECRET/);
  assert.doesNotMatch(example, /NEXT_PUBLIC_SUPABASE_SERVICE_ROLE/);
});

test("수정용 비밀 값은 해시로만 비교한다", () => {
  const secret = newEditSecret();
  const hash = hashEditSecret(secret);
  assert.equal(hash.length, 64);
  assert.notEqual(hash, secret);
  assert.equal(secretsMatch(secret, hash), true);
  assert.equal(secretsMatch(newEditSecret(), hash), false);
});
