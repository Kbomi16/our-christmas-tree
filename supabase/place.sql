-- 운영 DB의 자리 배정 함수를 고칩니다.
-- 기존 장식 위치는 바꾸지 않습니다.
-- 소프트 삭제된 자리는 다시 쓰지 않고, 빈 자리가 없으면 새 자리를 배정합니다.
-- Supabase SQL Editor에서 실행합니다. 이 파일만으로 운영에 자동 적용되지는 않습니다.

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

revoke all on function public.slot_position(integer) from public, anon, authenticated;
grant execute on function public.slot_position(integer) to service_role;
revoke all on function public.assign_ornament_place() from public, anon, authenticated;
grant execute on function public.assign_ornament_place() to service_role;
grant execute on function public.ornament_slot(integer) to service_role;
