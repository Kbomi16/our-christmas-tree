import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";

const psql = [
  process.env.PSQL,
  "psql",
  "/opt/homebrew/opt/postgresql@17/bin/psql",
  "/usr/local/opt/postgresql@17/bin/psql",
].find(candidate => candidate && spawnSync(candidate, ["--version"], { encoding: "utf8" }).status === 0) || "psql";
const schemaPath = new URL("../supabase/schema.sql", import.meta.url);
const placePath = new URL("../supabase/place.sql", import.meta.url);

function run(database, sql) {
  const result = spawnSync(psql, ["-d", database, "-v", "ON_ERROR_STOP=1", "-X", "-q", "-t", "-A"], {
    input: sql,
    encoding: "utf8",
  });
  if (result.status !== 0) {
    throw new Error(result.stderr || result.stdout || `psql exited ${result.status}`);
  }
  return result.stdout.trim();
}

function prepareDatabase(name) {
  spawnSync(psql, ["-d", "postgres", "-v", "ON_ERROR_STOP=1", "-X", "-q", "-c", `drop database if exists ${name}`], { encoding: "utf8" });
  const created = spawnSync(psql, ["-d", "postgres", "-v", "ON_ERROR_STOP=1", "-X", "-q", "-c", `create database ${name}`], { encoding: "utf8" });
  if (created.status !== 0) throw new Error(created.stderr || "database create failed");
  run(name, `
    do $$ begin
      if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
      if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
      if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin; end if;
    end $$;
    do $$ begin
      create publication supabase_realtime;
    exception when duplicate_object then null;
    end $$;
  `);
}

function applyFile(database, fileUrl) {
  const result = spawnSync(psql, ["-d", database, "-v", "ON_ERROR_STOP=1", "-X", "-q", "-f", fileUrl.pathname], { encoding: "utf8" });
  if (result.status !== 0) throw new Error(result.stderr || result.stdout || `failed to apply ${fileUrl.pathname}`);
}

function hang(database, count, prefix) {
  run(database, `
    insert into public.ornaments (shape, color, nickname, memo)
    select 'ball', 'red', '${prefix}' || g, 'memo'
    from generate_series(1, ${count}) g;
  `);
}

function positions(database) {
  return run(database, `
    select id || '|' || pos_x || '|' || pos_y || '|' || pos_z || '|' || coalesce(deleted_at::text, '')
    from public.ornaments
    order by id;
  `);
}

function assertNoDeletedOverlap(database) {
  const overlap = run(database, `
    select count(*)
    from public.ornaments fresh
    join public.ornaments gone on gone.deleted_at is not null
    where fresh.deleted_at is null
      and fresh.id > gone.id
      and abs(fresh.pos_x - gone.pos_x) < 0.000001
      and abs(fresh.pos_y - gone.pos_y) < 0.000001
      and abs(fresh.pos_z - gone.pos_z) < 0.000001;
  `);
  assert.equal(overlap, "0");
}

function assertPrivileges(database) {
  const row = run(database, `
    select
      has_function_privilege('service_role', 'public.assign_ornament_place()', 'execute') || ',' ||
      has_function_privilege('service_role', 'public.slot_position(integer)', 'execute') || ',' ||
      has_function_privilege('anon', 'public.assign_ornament_place()', 'execute') || ',' ||
      has_function_privilege('anon', 'public.slot_position(integer)', 'execute') || ',' ||
      has_function_privilege('authenticated', 'public.assign_ornament_place()', 'execute') || ',' ||
      has_function_privilege('authenticated', 'public.slot_position(integer)', 'execute');
  `);
  assert.equal(row, "true,true,false,false,false,false");
}

const productionPlace = `
create or replace function public.ornament_slot(slot_index integer)
returns table (level integer, degrees double precision)
language sql immutable set search_path = public as $$
  select level, degrees from (values
    (0, 0, -29), (1, 0, 39),
    (2, 1, -53), (3, 1, -7), (4, 1, 41),
    (5, 2, -62), (6, 2, -21), (7, 2, 17), (8, 2, 49),
    (9, 3, -68), (10, 3, -32), (11, 3, 1), (12, 3, 35), (13, 3, 63),
    (14, 0, 157), (15, 1, 150), (16, 1, 203), (17, 2, 142), (18, 2, 177), (19, 2, 222),
    (20, 3, 137), (21, 3, 163), (22, 3, 191), (23, 3, 222),
    (24, 2, 0), (25, 1, 78), (26, 3, -15), (27, 0, -94), (28, 2, -95), (29, 3, 52),
    (30, 1, -112), (31, 3, -50), (32, 0, 95), (33, 2, 103), (34, 1, -31), (35, 3, 91),
    (36, 2, 200), (37, 3, 176), (38, 1, 111), (39, 3, 18), (40, 2, -42), (41, 3, -92),
    (42, 0, -153), (43, 1, 16), (44, 3, 110), (45, 2, 36), (46, 1, -80), (47, 3, 210),
    (48, 1, 125), (49, 3, -125)
  ) as slots(idx, level, degrees) where idx = slot_index;
$$;

create table if not exists public.ornaments (
  id bigint generated always as identity primary key,
  shape text not null,
  color text not null,
  nickname text not null,
  memo text not null,
  pos_x double precision not null,
  pos_y double precision not null,
  pos_z double precision not null,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create or replace function public.slot_position(slot_index integer)
returns table (pos_x double precision, pos_y double precision, pos_z double precision)
language plpgsql immutable set search_path = public as $$
declare
  wrapped integer := slot_index % 50;
  slot_level integer;
  slot_degrees double precision;
  tier_y double precision;
  tier_r double precision;
  ornament_angle double precision;
  ornament_offset double precision;
  ornament_radius double precision;
begin
  select s.level, s.degrees into slot_level, slot_degrees from public.ornament_slot(wrapped) as s;
  tier_y := (array[4.02, 2.99, 1.94, 0.84])[slot_level + 1];
  tier_r := (array[0.99, 1.4, 1.79, 2.18])[slot_level + 1];
  ornament_angle := slot_degrees * pi() / 180;
  ornament_offset := case when wrapped >= 24 then case when wrapped % 2 = 1 then -0.22 else 0.27 end else 0.1 * sin(wrapped * 2.5) end;
  ornament_radius := tier_r - 0.095 - ornament_offset * 0.48;
  pos_x := sin(ornament_angle) * ornament_radius;
  pos_y := tier_y + 0.53 + ornament_offset;
  pos_z := cos(ornament_angle) * ornament_radius;
  return next;
end;
$$;

create or replace function public.assign_ornament_place()
returns trigger language plpgsql set search_path = public as $$
declare
  slot_index integer := 0;
  candidate record;
begin
  new.nickname := btrim(new.nickname);
  new.memo := btrim(new.memo);
  new.created_at := coalesce(new.created_at, now());
  perform pg_advisory_xact_lock(872314);
  loop
    select * into candidate from public.slot_position(slot_index);
    exit when not exists (
      select 1 from public.ornaments
      where abs(pos_x - candidate.pos_x) < 0.000001
        and abs(pos_y - candidate.pos_y) < 0.000001
        and abs(pos_z - candidate.pos_z) < 0.000001
    );
    slot_index := slot_index + 1;
    exit when slot_index >= 50;
  end loop;
  if slot_index >= 50 then
    slot_index := 0;
    loop
      select * into candidate from public.slot_position(slot_index);
      exit when not exists (
        select 1 from public.ornaments
        where abs(pos_x - candidate.pos_x) < 0.000001
          and abs(pos_y - candidate.pos_y) < 0.000001
          and abs(pos_z - candidate.pos_z) < 0.000001
          and (
            deleted_at is not null
            or id in (
              select id from public.ornaments where deleted_at is null order by id desc limit 49
            )
          )
      );
      slot_index := slot_index + 1;
      if slot_index >= 50 then
        raise exception '남은 장식 자리가 없습니다';
      end if;
    end loop;
  end if;
  new.pos_x := candidate.pos_x;
  new.pos_y := candidate.pos_y;
  new.pos_z := candidate.pos_z;
  return new;
end;
$$;

drop trigger if exists ornaments_assign_place on public.ornaments;
create trigger ornaments_assign_place before insert on public.ornaments
for each row execute function public.assign_ornament_place();
`;

test("삭제된 장식이 있어도 50개 이후 등록이 되고 삭제된 자리는 다시 쓰지 않는다", () => {
  const database = "ornament_place_schema";
  prepareDatabase(database);
  applyFile(database, schemaPath);
  hang(database, 50, "a");
  const before = positions(database);
  run(database, "update public.ornaments set deleted_at = now() where id in (1, 7, 19);");
  hang(database, 1, "b");
  const after = positions(database).split("\n");
  assert.equal(after.length, 51);
  for (const line of before.split("\n")) {
    const [id, x, y, z] = line.split("|");
    const kept = after.find(item => item.startsWith(`${id}|`));
    assert.ok(kept);
    const parts = kept.split("|");
    assert.equal(parts[1], x);
    assert.equal(parts[2], y);
    assert.equal(parts[3], z);
  }
  assertNoDeletedOverlap(database);
  assertPrivileges(database);
});

test("50개를 넘긴 뒤 하나를 삭제해도 새 장식을 등록할 수 있다", () => {
  const database = "ornament_place_overflow";
  prepareDatabase(database);
  applyFile(database, schemaPath);
  hang(database, 51, "c");
  run(database, "update public.ornaments set deleted_at = now() where id = 2;");
  hang(database, 1, "d");
  assert.equal(run(database, "select count(*) from public.ornaments where deleted_at is null;"), "51");
  assertNoDeletedOverlap(database);
});

test("운영 자리 배정 함수에 수정 SQL을 적용해도 기존 위치는 그대로이고 등록이 이어진다", () => {
  const database = "ornament_place_prod";
  prepareDatabase(database);
  run(database, productionPlace);
  hang(database, 8, "e");
  const before = positions(database);
  applyFile(database, placePath);
  assert.equal(positions(database), before);
  hang(database, 42, "f");
  run(database, "update public.ornaments set deleted_at = now() where id in (1, 4, 8);");
  hang(database, 1, "g");
  hang(database, 1, "h");
  run(database, "update public.ornaments set deleted_at = now() where id = (select max(id) from public.ornaments);");
  hang(database, 1, "i");
  assertNoDeletedOverlap(database);
  assertPrivileges(database);
  const shifted = run(database, `
    select count(*) from public.slot_position(50) later
    join public.slot_position(0) first
      on abs(later.pos_x - first.pos_x) < 0.000001
     and abs(later.pos_y - first.pos_y) < 0.000001
     and abs(later.pos_z - first.pos_z) < 0.000001;
  `);
  assert.equal(shifted, "0");
});
