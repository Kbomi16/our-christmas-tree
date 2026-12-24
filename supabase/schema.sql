-- 우리들의 크리스마스 트리
-- Supabase SQL Editor에서 실행합니다.
-- 로그인은 없고, anon 역할이 읽기와 등록만 할 수 있습니다.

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

create or replace function public.assign_ornament_place()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  slot_index integer;
  slot_level integer;
  slot_degrees double precision;
  tier_y double precision;
  tier_r double precision;
  ornament_angle double precision;
  ornament_offset double precision;
  ornament_radius double precision;
begin
  new.nickname := btrim(new.nickname);
  new.memo := btrim(new.memo);
  new.created_at := coalesce(new.created_at, now());
  slot_index := ((new.id - 1) % 50);
  select s.level, s.degrees into slot_level, slot_degrees
  from public.ornament_slot(slot_index) as s;
  tier_y := (array[4.02, 2.99, 1.94, 0.84])[slot_level + 1];
  tier_r := (array[0.99, 1.4, 1.79, 2.18])[slot_level + 1];
  ornament_angle := slot_degrees * pi() / 180;
  ornament_offset := case
    when slot_index >= 24 then case when slot_index % 2 = 1 then -0.22 else 0.27 end
    else 0.1 * sin(slot_index * 2.5)
  end;
  ornament_radius := tier_r - 0.095 - ornament_offset * 0.48;
  new.pos_x := sin(ornament_angle) * ornament_radius;
  new.pos_y := tier_y + 0.53 + ornament_offset;
  new.pos_z := cos(ornament_angle) * ornament_radius;
  return new;
end;
$$;

drop trigger if exists ornaments_assign_place on public.ornaments;
create trigger ornaments_assign_place
before insert on public.ornaments
for each row
execute function public.assign_ornament_place();

alter table public.ornaments enable row level security;
alter table public.ornaments force row level security;

revoke all on table public.ornaments from public, anon, authenticated;
grant insert on table public.ornaments to anon, authenticated;
grant select (id, shape, color, nickname, memo, pos_x, pos_y, pos_z, created_at)
  on table public.ornaments to anon, authenticated;
grant usage, select on sequence public.ornaments_id_seq to anon, authenticated;

drop policy if exists "누구나 장식을 읽을 수 있다" on public.ornaments;
create policy "누구나 장식을 읽을 수 있다"
  on public.ornaments
  for select
  to anon, authenticated
  using (true);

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

insert into public.ornaments (shape, color, nickname, memo, visitor_id)
select seed.shape, seed.color, seed.nickname, seed.memo, gen_random_uuid()
from (
  values
    ('ball', 'red', '루돌프', '오늘 밤엔 창밖을 살짝 봐 줘. 반짝이는 내 코가 보일지도 몰라!'),
    ('ball', 'gold', '별이', '따뜻한 불빛처럼 마음이 포근해지는 연말 보내요.'),
    ('ball', 'blue', '겨울이', '우리 내년에도 같이 눈사람 만들자'),
    ('bell', 'gold', '소리', '딸랑딸랑, 행복한 소식만 가득하길!'),
    ('heart', 'red', '보미', '올해도 함께해 줘서 고마워. 메리 크리스마스!'),
    ('ball', 'red', '노을', '모두가 편안한 밤이었으면 좋겠어요.'),
    ('heart', 'pink', '하늘', E'올해도 모두 수고 많았어요.\n메리 크리스마스!'),
    ('ball', 'gold', '유자', '따뜻한 유자차 한 잔 어때요?'),
    ('cane', 'red', '캔디', '달콤한 하루가 되길 바라요!'),
    ('ball', 'gold', '달빛', '오늘은 좋은 꿈 꿔요.'),
    ('gift', 'red', '산타', '이 글을 보고 있는 당신에게 행운을 보냅니다.'),
    ('ball', 'blue', '바다', '다음 겨울엔 같이 바다 보러 가자!'),
    ('ball', 'red', '체리', '즐거운 크리스마스 보내세요!'),
    ('star', 'gold', '반짝이', '소원 하나 빌고 가세요'),
    ('heart', 'pink', '두리', '보고 싶은 사람들과 행복한 시간 보내요.'),
    ('ball', 'mint', '솔잎', '언제나 푸른 마음으로!'),
    ('gift', 'red', '호두', '선물처럼 찾아온 오늘을 즐겨요.'),
    ('ball', 'red', '해님', '웃음 가득한 하루 보내길!'),
    ('bell', 'gold', '은하', '우리 집에도 예쁜 종을 달았어요.'),
    ('ball', 'gold', '버터', '쿠키 굽는 냄새가 가득한 크리스마스 아침.'),
    ('heart', 'red', '다정', '너의 새 출발을 응원해!'),
    ('star', 'gold', '초롱', '별처럼 빛나는 우리들'),
    ('ball', 'pink', '솜이', '첫눈이 내려서 네 생각이 났어.'),
    ('ball', 'blue', '하루', '행복한 기억 하나 더 만들고 가요.')
) as seed(shape, color, nickname, memo)
where not exists (select 1 from public.ornaments);
