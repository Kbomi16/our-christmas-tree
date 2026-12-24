-- 우크트
-- Supabase SQL Editor에서 실행합니다.
-- 로그인은 없고, anon 역할은 삭제되지 않은 장식만 읽을 수 있습니다.
-- 등록, 수정, 삭제는 서버가 비밀 키로 처리합니다.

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
  visitor_id uuid,
  browser_key uuid,
  edit_secret_hash text,
  deleted_at timestamptz,
  constraint ornaments_shape_check check (shape in ('ball', 'heart', 'star', 'gift', 'bell', 'cane')),
  constraint ornaments_color_check check (color in ('red', 'gold', 'mint', 'pink', 'blue')),
  constraint ornaments_nickname_check check (
    nickname = btrim(nickname)
    and char_length(nickname) between 1 and 10
  ),
  constraint ornaments_memo_check check (
    memo = btrim(memo)
    and char_length(memo) between 1 and 80
  )
);

create index if not exists ornaments_created_at_id_idx
  on public.ornaments (created_at desc, id desc);

create unique index if not exists ornaments_visitor_id_key
  on public.ornaments (visitor_id)
  where visitor_id is not null;

create unique index if not exists ornaments_edit_secret_hash_key
  on public.ornaments (edit_secret_hash)
  where edit_secret_hash is not null;

create unique index if not exists ornaments_browser_key_key
  on public.ornaments (browser_key)
  where browser_key is not null;

create or replace function public.ornament_slot(slot_index integer)
returns table (level integer, degrees double precision)
language sql
immutable
set search_path = public
as $$
  select level, degrees
  from (
    values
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
  ) as slots(idx, level, degrees)
  where idx = slot_index;
$$;

create or replace function public.slot_position(slot_index integer)
returns table (pos_x double precision, pos_y double precision, pos_z double precision)
language plpgsql
immutable
set search_path = public
as $$
declare
  safe_index integer := greatest(coalesce(slot_index, 0), 0);
  cycle integer := safe_index / 50;
  wrapped integer := safe_index % 50;
  slot_level integer;
  slot_degrees double precision;
  tier_y double precision;
  tier_r double precision;
  ornament_angle double precision;
  ornament_offset double precision;
  ornament_radius double precision;
begin
  select s.level, s.degrees into slot_level, slot_degrees
  from public.ornament_slot(wrapped) as s;
  tier_y := (array[4.02, 2.99, 1.94, 0.84])[slot_level + 1];
  tier_r := (array[0.99, 1.4, 1.79, 2.18])[slot_level + 1];
  ornament_angle := slot_degrees * pi() / 180 + cycle * 0.19;
  ornament_offset := case
    when wrapped >= 24 then case when wrapped % 2 = 1 then -0.22 else 0.27 end
    else 0.1 * sin(wrapped * 2.5)
  end;
  ornament_radius := tier_r - 0.095 - ornament_offset * 0.48;
  pos_x := sin(ornament_angle) * ornament_radius;
  pos_y := tier_y + 0.53 + ornament_offset + cycle * 0.021;
  pos_z := cos(ornament_angle) * ornament_radius;
  return next;
end;
$$;

create or replace function public.assign_ornament_place()
returns trigger
language plpgsql
set search_path = public
as $$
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
              select id from public.ornaments
              where deleted_at is null
              order by id desc
              limit 49
            )
          )
      );
      slot_index := slot_index + 1;
      exit when slot_index >= 50;
    end loop;
  end if;

  if slot_index >= 50 then
    slot_index := 50;
    loop
      select * into candidate from public.slot_position(slot_index);
      exit when not exists (
        select 1 from public.ornaments
        where abs(pos_x - candidate.pos_x) < 0.000001
          and abs(pos_y - candidate.pos_y) < 0.000001
          and abs(pos_z - candidate.pos_z) < 0.000001
      );
      slot_index := slot_index + 1;
    end loop;
  end if;

  new.pos_x := candidate.pos_x;
  new.pos_y := candidate.pos_y;
  new.pos_z := candidate.pos_z;
  return new;
end;
$$;

drop trigger if exists ornaments_assign_place on public.ornaments;
create trigger ornaments_assign_place
before insert on public.ornaments
for each row
execute function public.assign_ornament_place();

create or replace function public.keep_ornament_identity()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.id := old.id;
  new.created_at := old.created_at;
  new.pos_x := old.pos_x;
  new.pos_y := old.pos_y;
  new.pos_z := old.pos_z;
  new.visitor_id := old.visitor_id;
  if old.browser_key is not null then
    new.browser_key := old.browser_key;
  end if;
  new.nickname := btrim(new.nickname);
  new.memo := btrim(new.memo);
  return new;
end;
$$;

drop trigger if exists ornaments_keep_identity on public.ornaments;
create trigger ornaments_keep_identity
before update on public.ornaments
for each row
execute function public.keep_ornament_identity();

alter table public.ornaments enable row level security;
alter table public.ornaments force row level security;

revoke all on table public.ornaments from public, anon, authenticated;
grant select (id, shape, color, nickname, memo, pos_x, pos_y, pos_z, created_at)
  on table public.ornaments to anon, authenticated;
grant select, insert, update on table public.ornaments to service_role;
grant usage, select on sequence public.ornaments_id_seq to service_role;

drop policy if exists "누구나 장식을 읽을 수 있다" on public.ornaments;
create policy "누구나 장식을 읽을 수 있다"
  on public.ornaments
  for select
  to anon, authenticated
  using (deleted_at is null);

drop policy if exists "누구나 장식을 등록할 수 있다" on public.ornaments;

create or replace function public.already_hung(visitor uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.ornaments
    where visitor_id = visitor or browser_key = visitor
  );
$$;

revoke all on function public.already_hung(uuid) from public, anon, authenticated;

revoke all on function public.slot_position(integer) from public, anon, authenticated;
grant execute on function public.slot_position(integer) to service_role;
revoke all on function public.assign_ornament_place() from public, anon, authenticated;
grant execute on function public.assign_ornament_place() to service_role;
grant execute on function public.ornament_slot(integer) to service_role;

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'ornaments'
  ) then
    alter publication supabase_realtime add table public.ornaments;
  end if;
end;
$$;
