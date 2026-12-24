-- 한 브라우저 식별자로는 장식을 하나만 등록할 수 있게 합니다.
-- 기존 schema.sql을 이미 실행한 프로젝트에 이어서 실행합니다.

alter table public.ornaments
  add column if not exists visitor_id uuid;

revoke select on table public.ornaments from anon, authenticated;
grant select (id, shape, color, nickname, memo, pos_x, pos_y, pos_z, created_at)
  on public.ornaments to anon, authenticated;

create unique index if not exists ornaments_visitor_id_key
  on public.ornaments (visitor_id)
  where visitor_id is not null;

drop policy if exists "누구나 장식을 등록할 수 있다" on public.ornaments;
create policy "누구나 장식을 등록할 수 있다"
  on public.ornaments
  for insert
  to anon, authenticated
  with check (
    visitor_id is not null
    and shape in ('ball', 'heart', 'star', 'gift', 'bell', 'cane')
    and color in ('red', 'gold', 'mint', 'pink', 'blue')
    and nickname = btrim(nickname)
    and char_length(nickname) between 1 and 10
    and memo = btrim(memo)
    and char_length(memo) between 1 and 80
  );

create or replace function public.already_hung(visitor uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.ornaments where visitor_id = visitor
  );
$$;

revoke all on function public.already_hung(uuid) from public;
grant execute on function public.already_hung(uuid) to anon, authenticated;
