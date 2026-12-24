-- 내 장식 수정, 서버 등록, 관리자 소프트 삭제를 위해 기존 프로젝트에 이어서 실행합니다.
-- 기존 장식 행은 지우지 않습니다.

alter table public.ornaments
  add column if not exists browser_key uuid,
  add column if not exists edit_secret_hash text,
  add column if not exists deleted_at timestamptz;

create unique index if not exists ornaments_edit_secret_hash_key
  on public.ornaments (edit_secret_hash)
  where edit_secret_hash is not null;

create unique index if not exists ornaments_browser_key_key
  on public.ornaments (browser_key)
  where browser_key is not null;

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
