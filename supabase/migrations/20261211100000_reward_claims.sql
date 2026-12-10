-- FitQuest - server-side reward claims
-- Daily and season rewards are validated and paid by the database. Clients
-- cannot insert claims or update coins directly through the Data API.

create table if not exists public.reward_claims (
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('daily', 'season', 'quest', 'duel')),
  claim_key text not null,
  coins integer not null default 0,
  xp integer not null default 0,
  created_at timestamptz not null default now(),
  primary key (user_id, kind, claim_key)
);

alter table public.reward_claims enable row level security;

drop policy if exists "Users can view own reward claims" on public.reward_claims;
create policy "Users can view own reward claims"
  on public.reward_claims for select
  to authenticated
  using ((select auth.uid()) = user_id);

create table if not exists public.daily_reward_catalog (
  day integer primary key check (day between 1 and 7),
  coins integer not null,
  xp integer not null,
  shield integer not null default 0
);

insert into public.daily_reward_catalog (day, coins, xp, shield) values
  (1, 20, 20, 0),
  (2, 30, 30, 0),
  (3, 40, 40, 0),
  (4, 50, 50, 0),
  (5, 60, 60, 0),
  (6, 80, 80, 0),
  (7, 120, 120, 1)
on conflict (day) do update set coins = excluded.coins, xp = excluded.xp, shield = excluded.shield;

create table if not exists public.season_reward_catalog (
  level integer primary key check (level between 1 and 30),
  coins integer not null,
  chest text check (chest in ('Rare', 'Epic') or chest is null)
);

insert into public.season_reward_catalog (level, coins, chest)
select
  level,
  case when level % 5 = 0 then 100 else 25 + level * 2 end,
  case when level = 30 then 'Epic' when level % 5 = 0 then 'Rare' else null end
from generate_series(1, 30) as level
on conflict (level) do update set coins = excluded.coins, chest = excluded.chest;

create or replace function public.apply_profile_reward(
  p_user_id uuid,
  p_coins integer,
  p_xp integer
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_level integer;
  v_exp integer;
begin
  select level, total_exp into v_level, v_exp
  from public.profiles
  where id = p_user_id
  for update;

  if v_level is null then
    return;
  end if;

  v_exp := v_exp + greatest(coalesce(p_xp, 0), 0);
  while v_level < 1000 and v_exp >= 100 * v_level loop
    v_exp := v_exp - 100 * v_level;
    v_level := v_level + 1;
  end loop;
  if v_level >= 1000 then
    v_level := 1000;
    v_exp := 0;
  end if;

  update public.profiles
  set coins = coins + greatest(coalesce(p_coins, 0), 0),
      level = v_level,
      total_exp = v_exp,
      updated_at = now()
  where id = p_user_id;
end;
$$;

create or replace function public.claim_daily_reward()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_today date := (now() at time zone 'Europe/Warsaw')::date;
  v_count integer;
  v_day integer;
  v_reward public.daily_reward_catalog;
  v_claimed boolean;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.reward_claims
    where user_id = v_uid and kind = 'daily' and claim_key = v_today::text
  ) then
    return jsonb_build_object('already_claimed', true, 'coins', 0, 'xp', 0, 'shield', 0, 'day', 0);
  end if;

  select count(*) into v_count
  from public.reward_claims
  where user_id = v_uid and kind = 'daily';

  v_day := (v_count % 7) + 1;
  select * into v_reward from public.daily_reward_catalog where day = v_day;

  insert into public.reward_claims (user_id, kind, claim_key, coins, xp)
  values (v_uid, 'daily', v_today::text, v_reward.coins, v_reward.xp)
  on conflict do nothing
  returning true into v_claimed;

  if v_claimed is null then
    return jsonb_build_object('already_claimed', true, 'coins', 0, 'xp', 0, 'shield', 0, 'day', 0);
  end if;

  perform public.apply_profile_reward(v_uid, v_reward.coins, v_reward.xp);

  return jsonb_build_object(
    'already_claimed', false,
    'day', v_day,
    'coins', v_reward.coins,
    'xp', v_reward.xp,
    'shield', v_reward.shield
  );
end;
$$;

create or replace function public.claim_season_reward(p_level integer)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_season text := to_char(now() at time zone 'Europe/Warsaw', 'YYYY-MM');
  v_xp integer;
  v_level integer;
  v_reward public.season_reward_catalog;
  v_claimed boolean;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;
  if p_level is null or p_level < 1 or p_level > 30 then
    raise exception 'invalid_level' using errcode = 'P0001';
  end if;

  select coalesce(sum(exp_gained), 0)::integer into v_xp
  from public.workouts
  where user_id = v_uid
    and to_char(completed_at at time zone 'Europe/Warsaw', 'YYYY-MM') = v_season;

  v_level := least(30, v_xp / 200);
  if p_level > v_level then
    raise exception 'level_not_reached' using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.reward_claims
    where user_id = v_uid and kind = 'season' and claim_key = v_season || ':' || p_level
  ) then
    return jsonb_build_object('already_claimed', true, 'coins', 0, 'xp', 0, 'chest', null, 'level', p_level);
  end if;

  select * into v_reward from public.season_reward_catalog where level = p_level;

  insert into public.reward_claims (user_id, kind, claim_key, coins, xp)
  values (v_uid, 'season', v_season || ':' || p_level, v_reward.coins, 0)
  on conflict do nothing
  returning true into v_claimed;

  if v_claimed is null then
    return jsonb_build_object('already_claimed', true, 'coins', 0, 'xp', 0, 'chest', null, 'level', p_level);
  end if;

  perform public.apply_profile_reward(v_uid, v_reward.coins, 0);

  return jsonb_build_object(
    'already_claimed', false,
    'level', p_level,
    'coins', v_reward.coins,
    'xp', 0,
    'chest', v_reward.chest
  );
end;
$$;

create or replace function public.claim_duel(p_duel_id uuid)
returns public.duels
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_duel public.duels;
  v_count integer;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  select * into v_duel
  from public.duels
  where id = p_duel_id
    and status = 'accepted'
    and v_uid in (challenger_id, opponent_id);

  if v_duel.id is null then
    raise exception 'duel_not_found' using errcode = 'P0001';
  end if;

  select count(*)::integer into v_count
  from public.workouts
  where user_id = v_uid
    and completed_at >= v_duel.week_start::timestamptz
    and completed_at < (v_duel.week_start + 7)::timestamptz;

  if v_count < v_duel.target then
    raise exception 'target_not_reached' using errcode = 'P0001';
  end if;

  update public.duels
  set status = 'completed',
      winner_id = v_uid,
      completed_at = now()
  where id = v_duel.id
  returning * into v_duel;

  insert into public.reward_claims (user_id, kind, claim_key, coins, xp)
  values (v_uid, 'duel', v_duel.id::text, 120, 120)
  on conflict do nothing;

  perform public.apply_profile_reward(v_uid, 120, 120);

  return v_duel;
end;
$$;

revoke execute on function public.claim_daily_reward() from public, anon;
revoke execute on function public.claim_season_reward(integer) from public, anon;
revoke execute on function public.claim_duel(uuid) from public, anon;
revoke execute on function public.apply_profile_reward(uuid, integer, integer) from public, anon, authenticated;

grant execute on function public.claim_daily_reward() to authenticated;
grant execute on function public.claim_season_reward(integer) to authenticated;
grant execute on function public.claim_duel(uuid) to authenticated;
