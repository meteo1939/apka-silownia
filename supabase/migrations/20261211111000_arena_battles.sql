-- FitQuest - Arena battles
-- Server-authoritative battles with active abilities, seeded RNG and replay.
-- Clients only send an action; damage, rewards and MMR are calculated here.

create table if not exists public.arena_battles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  opponent_user_id uuid references auth.users(id) on delete set null,
  opponent_key text,
  opponent_name text not null,
  opponent_kind text not null check (opponent_kind in ('player', 'bot', 'boss')),
  is_boss boolean not null default false,
  player_snapshot jsonb not null,
  opponent_snapshot jsonb not null,
  seed bigint not null,
  modifier text not null default 'standard',
  status text not null default 'active' check (status in ('active', 'won', 'lost')),
  turn integer not null default 0,
  player_hp integer not null,
  player_max_hp integer not null,
  player_energy integer not null,
  player_max_energy integer not null,
  enemy_hp integer not null,
  enemy_max_hp integer not null,
  enemy_energy integer not null,
  enemy_max_energy integer not null,
  player_guard boolean not null default false,
  enemy_guard boolean not null default false,
  player_focus integer not null default 0,
  enemy_focus integer not null default 0,
  events jsonb not null default '[]'::jsonb,
  reward_coins integer not null default 0,
  reward_prestige integer not null default 0,
  reward_xp integer not null default 0,
  reward_item jsonb,
  first_win boolean not null default false,
  streak_after integer not null default 0,
  rating_before integer not null default 1000,
  rating_after integer not null default 1000,
  rating_delta integer not null default 0,
  request_key text,
  rematch_of uuid references public.arena_battles(id) on delete set null,
  created_at timestamptz not null default now(),
  finished_at timestamptz,
  unique (user_id, request_key)
);

alter table public.arena_battles enable row level security;

drop policy if exists "Users can view own arena battles" on public.arena_battles;
create policy "Users can view own arena battles"
  on public.arena_battles for select
  to authenticated
  using ((select auth.uid()) = user_id);

create index if not exists arena_battles_user_idx on public.arena_battles (user_id, created_at desc);
create index if not exists arena_battles_opponent_idx on public.arena_battles (opponent_user_id, created_at desc);
create index if not exists arena_battles_status_idx on public.arena_battles (user_id, status);

create or replace function public.arena_roll(p_seed bigint, p_turn integer, p_label text)
returns numeric
language sql
immutable
as $$
  select (
    abs(hashtextextended(
      coalesce(p_seed, 0)::text || ':' || coalesce(p_turn, 0)::text || ':' || coalesce(p_label, ''),
      0
    )) % 10000
  )::numeric / 100.0;
$$;

create or replace function public.arena_attack_roll(
  p_attacker jsonb,
  p_defender jsonb,
  p_action text,
  p_energy integer,
  p_guard boolean,
  p_focus integer,
  p_modifier text,
  p_seed bigint,
  p_turn integer,
  p_actor text
)
returns jsonb
language plpgsql
immutable
as $$
declare
  v_action text := coalesce(p_action, 'strike');
  v_energy integer := greatest(0, coalesce(p_energy, 0));
  v_focus integer := greatest(0, coalesce(p_focus, 0));
  v_cost integer := 0;
  v_dodge_chance numeric;
  v_crit_chance numeric;
  v_variance numeric;
  v_raw numeric;
  v_armor numeric;
  v_damage integer;
  v_blocked boolean := false;
  v_dodge boolean := false;
  v_crit boolean := false;
  v_counter boolean := false;
  v_counter_bonus numeric := 1.0;
  v_roll numeric;
begin
  if v_action not in ('strike', 'heavy', 'block', 'focus') then
    v_action := 'strike';
  end if;

  if v_action = 'block' then
    return jsonb_build_object(
      'action', 'block',
      'outcome', 'guard',
      'damage', 0,
      'energyDelta', 20,
      'guard', true,
      'focus', v_focus,
      'crit', false,
      'blocked', false,
      'dodge', false,
      'heal', 0
    );
  end if;

  if v_action = 'focus' then
    return jsonb_build_object(
      'action', 'focus',
      'outcome', 'focus',
      'damage', 0,
      'energyDelta', case when p_modifier = 'no_heal' then 55 else 40 end,
      'guard', false,
      'focus', least(3, v_focus + 1),
      'crit', false,
      'blocked', false,
      'dodge', false,
      'heal', case when p_modifier = 'no_heal' then 0 else round(coalesce((p_attacker->>'maxHp')::numeric, 100) * 0.08)::integer end
    );
  end if;

  if v_action = 'heavy' then
    if v_energy < 35 then
      v_action := 'strike';
    else
      v_cost := 35;
    end if;
  end if;

  v_dodge_chance := coalesce((p_defender->>'dodge')::numeric, 0)
    + case when v_action = 'heavy' then 8 else 0 end;
  v_roll := public.arena_roll(p_seed, p_turn, p_actor || ':dodge');
  if v_roll < v_dodge_chance then
    return jsonb_build_object(
      'action', v_action,
      'outcome', 'dodge',
      'damage', 0,
      'energyDelta', -v_cost + case when v_action = 'strike' then 10 else 0 end,
      'guard', false,
      'focus', 0,
      'crit', false,
      'blocked', false,
      'dodge', true,
      'counter', false,
      'heal', 0
    );
  end if;

  v_crit_chance := coalesce((p_attacker->>'crit')::numeric, 0)
    + (v_focus * 15)
    + case when v_action = 'heavy' then 10 else 0 end
    + case when p_modifier = 'crit' then 15 else 0 end;
  v_roll := public.arena_roll(p_seed, p_turn, p_actor || ':crit');
  v_crit := v_roll < least(95, v_crit_chance);

  v_variance := 0.85 + (public.arena_roll(p_seed, p_turn, p_actor || ':variance') / 100.0 * 0.30);
  v_counter := (
    (p_attacker->>'mainStat') = 'Chest' and (p_defender->>'mainStat') = 'Back'
  ) or (
    (p_attacker->>'mainStat') = 'Back' and (p_defender->>'mainStat') = 'Legs'
  ) or (
    (p_attacker->>'mainStat') = 'Legs' and (p_defender->>'mainStat') = 'Core'
  ) or (
    (p_attacker->>'mainStat') = 'Core' and (p_defender->>'mainStat') = 'Shoulders'
  ) or (
    (p_attacker->>'mainStat') = 'Shoulders' and (p_defender->>'mainStat') = 'Arms'
  ) or (
    (p_attacker->>'mainStat') = 'Arms' and (p_defender->>'mainStat') = 'Chest'
  );
  v_counter_bonus := case when v_counter then 1.10 else 1.0 end;

  v_raw := coalesce((p_attacker->>'damage')::numeric, 10)
    * case when v_action = 'heavy' then 1.8 else 1.0 end
    * case when v_crit then 2.2 else 1.0 end
    * v_variance
    * v_counter_bonus
    * case when p_modifier = 'blood' then 1.15 else 1.0 end;

  v_armor := coalesce((p_defender->>'armor')::numeric, 0)
    * case when p_modifier = 'iron' then 1.30 else 1.0 end
    * case when p_modifier = 'blood' then 0.90 else 1.0 end;

  if coalesce(p_guard, false) then
    v_raw := v_raw * 0.35;
    v_blocked := true;
  end if;

  v_damage := greatest(1, round(v_raw - (v_armor * 0.4))::integer);

  return jsonb_build_object(
    'action', v_action,
    'outcome', case when v_blocked then 'block' when v_crit then 'crit' else 'hit' end,
    'damage', v_damage,
    'energyDelta', -v_cost + case when v_action = 'strike' then 10 else 0 end,
    'guard', false,
    'focus', 0,
    'crit', v_crit,
    'blocked', v_blocked,
    'dodge', false,
    'counter', v_counter,
    'heal', 0
  );
end;
$$;

create or replace function public.arena_start_battle(
  p_opponent_user uuid default null,
  p_bot_key text default null,
  p_boss boolean default false,
  p_request_key text default null,
  p_rematch_of uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_request text := coalesce(nullif(trim(p_request_key), ''), gen_random_uuid()::text);
  v_existing jsonb;
  v_profile public.arena_profiles%rowtype;
  v_player jsonb;
  v_opponent jsonb;
  v_opponent_kind text;
  v_opponent_user uuid;
  v_opponent_key text;
  v_modifier text;
  v_seed bigint;
  v_player_hp integer;
  v_player_max_hp integer;
  v_player_energy integer;
  v_player_max_energy integer;
  v_enemy_hp integer;
  v_enemy_max_hp integer;
  v_enemy_energy integer;
  v_enemy_max_energy integer;
  v_battle_id uuid;
  v_power integer;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  select public.arena_battle_state(id) into v_existing
  from public.arena_battles
  where user_id = v_uid and request_key = v_request
  limit 1;
  if v_existing is not null then
    return v_existing;
  end if;

  if exists (
    select 1 from public.arena_battles
    where user_id = v_uid and status = 'active'
  ) then
    raise exception 'battle_in_progress' using errcode = 'P0001';
  end if;

  perform public.arena_sync_profile();
  select * into v_profile from public.arena_profiles where user_id = v_uid;
  if v_profile.fights_left <= 0 then
    raise exception 'no_fights' using errcode = 'P0001';
  end if;

  v_player := public.arena_build_snapshot(v_uid);
  v_power := coalesce((v_player->>'power')::integer, 6);

  if coalesce(p_boss, false) then
    if exists (
      select 1 from public.arena_battles
      where user_id = v_uid
        and is_boss
        and status = 'won'
        and created_at >= public.arena_week_start()::timestamptz
    ) then
      raise exception 'boss_already_defeated' using errcode = 'P0001';
    end if;
    v_opponent := public.arena_boss_snapshot(v_power);
    v_opponent_kind := 'boss';
    v_opponent_user := null;
    v_opponent_key := v_opponent->>'botKey';
  elsif p_opponent_user is not null then
    if p_opponent_user = v_uid then
      raise exception 'cannot_challenge_self' using errcode = 'P0001';
    end if;
    perform public.arena_ensure_profile(p_opponent_user);
    v_opponent := public.arena_build_snapshot(p_opponent_user);
    if v_opponent is null then
      raise exception 'opponent_not_found' using errcode = 'P0001';
    end if;
    v_opponent_kind := 'player';
    v_opponent_user := p_opponent_user;
    v_opponent_key := null;
  else
    if p_bot_key is null or p_bot_key not in ('iron', 'storm', 'viper', 'titan', 'ghost', 'ember') then
      raise exception 'invalid_opponent' using errcode = 'P0001';
    end if;
    v_opponent := public.arena_bot_snapshot(p_bot_key, v_power);
    v_opponent_kind := 'bot';
    v_opponent_user := null;
    v_opponent_key := p_bot_key;
  end if;

  v_modifier := public.arena_daily_modifier()->>'key';
  v_seed := abs(hashtextextended(v_request || clock_timestamp()::text, 0));

  v_player_max_hp := coalesce((v_player->>'maxHp')::integer, 100);
  v_player_max_energy := coalesce((v_player->>'maxEnergy')::integer, 50);
  v_enemy_max_hp := coalesce((v_opponent->>'maxHp')::integer, 100);
  v_enemy_max_energy := coalesce((v_opponent->>'maxEnergy')::integer, 50);
  v_player_hp := v_player_max_hp;
  v_enemy_hp := v_enemy_max_hp;
  v_player_energy := v_player_max_energy;
  v_enemy_energy := v_enemy_max_energy;

  if v_modifier = 'energy' then
    v_player_energy := least(v_player_max_energy, v_player_energy + 25);
    v_enemy_energy := least(v_enemy_max_energy, v_enemy_energy + 25);
  end if;

  insert into public.arena_battles (
    user_id, opponent_user_id, opponent_key, opponent_name, opponent_kind, is_boss,
    player_snapshot, opponent_snapshot, seed, modifier, status, turn,
    player_hp, player_max_hp, player_energy, player_max_energy,
    enemy_hp, enemy_max_hp, enemy_energy, enemy_max_energy,
    events, request_key, rematch_of
  ) values (
    v_uid, v_opponent_user, v_opponent_key,
    coalesce(v_opponent->>'namePl', v_opponent->>'name', 'Gladiator'),
    v_opponent_kind, v_opponent_kind = 'boss',
    v_player, v_opponent, v_seed, v_modifier, 'active', 0,
    v_player_hp, v_player_max_hp, v_player_energy, v_player_max_energy,
    v_enemy_hp, v_enemy_max_hp, v_enemy_energy, v_enemy_max_energy,
    jsonb_build_array(jsonb_build_object(
      'turn', 0, 'actor', 'system', 'action', 'start', 'outcome', 'start', 'damage', 0,
      'playerHp', v_player_hp, 'enemyHp', v_enemy_hp,
      'playerEnergy', v_player_energy, 'enemyEnergy', v_enemy_energy,
      'playerGuard', false, 'enemyGuard', false,
      'playerFocus', 0, 'enemyFocus', 0
    )),
    v_request, p_rematch_of
  )
  returning id into v_battle_id;

  update public.arena_profiles
  set fights_left = greatest(0, fights_left - 1),
      fights_date = public.arena_today(),
      updated_at = now()
  where user_id = v_uid;

  return public.arena_battle_state(v_battle_id);
end;
$$;

create or replace function public.arena_battle_state(p_battle_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_battle public.arena_battles%rowtype;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  select * into v_battle
  from public.arena_battles
  where id = p_battle_id and user_id = v_uid;

  if v_battle.id is null then
    raise exception 'battle_not_found' using errcode = 'P0001';
  end if;

  return jsonb_build_object(
    'id', v_battle.id,
    'status', v_battle.status,
    'opponentKind', v_battle.opponent_kind,
    'isBoss', v_battle.is_boss,
    'opponent', v_battle.opponent_snapshot,
    'player', v_battle.player_snapshot,
    'events', v_battle.events,
    'turn', v_battle.turn,
    'playerHp', v_battle.player_hp,
    'playerMaxHp', v_battle.player_max_hp,
    'playerEnergy', v_battle.player_energy,
    'playerMaxEnergy', v_battle.player_max_energy,
    'enemyHp', v_battle.enemy_hp,
    'enemyMaxHp', v_battle.enemy_max_hp,
    'enemyEnergy', v_battle.enemy_energy,
    'enemyMaxEnergy', v_battle.enemy_max_energy,
    'playerGuard', v_battle.player_guard,
    'enemyGuard', v_battle.enemy_guard,
    'playerFocus', v_battle.player_focus,
    'enemyFocus', v_battle.enemy_focus,
    'modifier', public.arena_modifier_by_key(v_battle.modifier),
    'reward', jsonb_build_object(
      'coins', v_battle.reward_coins,
      'prestige', v_battle.reward_prestige,
      'xp', v_battle.reward_xp,
      'item', v_battle.reward_item,
      'firstWin', v_battle.first_win,
      'streak', v_battle.streak_after
    ),
    'ratingBefore', v_battle.rating_before,
    'ratingAfter', v_battle.rating_after,
    'ratingDelta', v_battle.rating_delta,
    'createdAt', v_battle.created_at,
    'finishedAt', v_battle.finished_at,
    'canRematch', v_battle.status <> 'active'
      and not (v_battle.is_boss and v_battle.status = 'won')
  );
end;
$$;

create or replace function public.arena_finish_battle(p_battle_id uuid, p_won boolean)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_battle public.arena_battles%rowtype;
  v_profile public.arena_profiles%rowtype;
  v_my_rating integer;
  v_opp_rating integer;
  v_expected numeric;
  v_delta integer;
  v_rating_after integer;
  v_power integer;
  v_mult numeric;
  v_coins integer := 0;
  v_prestige integer := 0;
  v_xp integer := 0;
  v_item jsonb;
  v_first_win boolean := false;
  v_streak integer := 0;
  v_events jsonb;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  select * into v_battle
  from public.arena_battles
  where id = p_battle_id and user_id = v_uid
  for update;

  if v_battle.id is null then
    raise exception 'battle_not_found' using errcode = 'P0001';
  end if;
  if v_battle.status <> 'active' then
    return public.arena_battle_state(p_battle_id);
  end if;

  perform public.arena_sync_profile();
  select * into v_profile from public.arena_profiles where user_id = v_uid for update;
  v_my_rating := v_profile.rating;
  v_opp_rating := coalesce((v_battle.opponent_snapshot->>'rating')::integer, 1000);

  v_expected := 1.0 / (1.0 + power(10.0::numeric, (v_opp_rating - v_my_rating)::numeric / 400.0));
  v_delta := round(32.0 * ((case when p_won then 1.0 else 0.0 end) - v_expected))::integer;
  if p_won and v_delta < 8 then
    v_delta := 8;
  elsif not p_won and v_delta > -8 then
    v_delta := -8;
  end if;
  v_rating_after := greatest(400, v_my_rating + v_delta);

  if p_won then
    v_power := coalesce((v_battle.opponent_snapshot->>'power')::integer, 6);
    v_mult := coalesce((v_battle.opponent_snapshot->>'rewardMultiplier')::numeric, 1.0);
    if v_battle.modifier = 'weekend' then
      v_mult := v_mult * 1.25;
    end if;
    v_coins := round((30 + v_power * 1.2) * v_mult)::integer;
    v_prestige := round((8 + v_power * 0.5) * v_mult)::integer;
    v_xp := round(v_coins * 0.8)::integer;
    v_streak := v_profile.streak + 1;

    if v_profile.last_daily_bonus is distinct from public.arena_today() then
      v_coins := v_coins + 50;
      v_first_win := true;
    end if;

    if v_battle.is_boss then
      v_item := public.arena_grant_item(v_uid, 'Epic');
      v_coins := v_coins + 100;
    elsif v_streak in (3, 5, 10) then
      v_item := public.arena_grant_item(
        v_uid,
        case v_streak when 10 then 'Legendary' when 5 then 'Epic' else 'Rare' end
      );
    end if;
  end if;

  if v_coins > 0 or v_xp > 0 then
    perform public.apply_profile_reward(v_uid, v_coins, v_xp);
  end if;
  if v_prestige > 0 then
    update public.profiles
    set prestige = prestige + v_prestige,
        updated_at = now()
    where id = v_uid;
  end if;

  update public.arena_profiles
  set rating = v_rating_after,
      weekly_wins = weekly_wins + case when p_won then 1 else 0 end,
      weekly_losses = weekly_losses + case when p_won then 0 else 1 end,
      weekly_best_streak = greatest(weekly_best_streak, v_streak),
      season_wins = season_wins + case when p_won then 1 else 0 end,
      season_losses = season_losses + case when p_won then 0 else 1 end,
      streak = v_streak,
      best_streak = greatest(best_streak, v_streak),
      last_daily_bonus = case when v_first_win then public.arena_today() else last_daily_bonus end,
      updated_at = now()
  where user_id = v_uid;

  v_events := v_battle.events || jsonb_build_array(jsonb_build_object(
    'turn', v_battle.turn,
    'actor', 'system',
    'action', 'finish',
    'outcome', case when p_won then 'won' else 'lost' end,
    'damage', 0,
    'playerHp', v_battle.player_hp,
    'enemyHp', v_battle.enemy_hp,
    'playerEnergy', v_battle.player_energy,
    'enemyEnergy', v_battle.enemy_energy,
    'playerGuard', v_battle.player_guard,
    'enemyGuard', v_battle.enemy_guard,
    'playerFocus', v_battle.player_focus,
    'enemyFocus', v_battle.enemy_focus,
    'rewardCoins', v_coins,
    'rewardPrestige', v_prestige,
    'rewardXp', v_xp,
    'ratingDelta', v_delta
  ));

  update public.arena_battles
  set status = case when p_won then 'won' else 'lost' end,
      reward_coins = v_coins,
      reward_prestige = v_prestige,
      reward_xp = v_xp,
      reward_item = v_item,
      first_win = v_first_win,
      streak_after = v_streak,
      rating_before = v_my_rating,
      rating_after = v_rating_after,
      rating_delta = v_delta,
      events = v_events,
      finished_at = now()
  where id = p_battle_id;

  return public.arena_battle_state(p_battle_id);
end;
$$;

create or replace function public.arena_battle_action(p_battle_id uuid, p_action text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_battle public.arena_battles%rowtype;
  v_player jsonb;
  v_enemy jsonb;
  v_turn integer;
  v_player_hp integer;
  v_player_max_hp integer;
  v_player_energy integer;
  v_player_max_energy integer;
  v_player_guard boolean;
  v_player_focus integer;
  v_enemy_hp integer;
  v_enemy_max_hp integer;
  v_enemy_energy integer;
  v_enemy_max_energy integer;
  v_enemy_guard boolean;
  v_enemy_focus integer;
  v_result jsonb;
  v_event jsonb;
  v_events jsonb;
  v_enemy_action text;
  v_roll numeric;
  v_heal integer;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  select * into v_battle
  from public.arena_battles
  where id = p_battle_id and user_id = v_uid
  for update;

  if v_battle.id is null then
    raise exception 'battle_not_found' using errcode = 'P0001';
  end if;
  if v_battle.status <> 'active' then
    raise exception 'battle_not_active' using errcode = 'P0001';
  end if;

  v_player := v_battle.player_snapshot;
  v_enemy := v_battle.opponent_snapshot;
  v_turn := v_battle.turn + 1;
  v_player_hp := v_battle.player_hp;
  v_player_max_hp := v_battle.player_max_hp;
  v_player_energy := v_battle.player_energy;
  v_player_max_energy := v_battle.player_max_energy;
  v_player_guard := v_battle.player_guard;
  v_player_focus := v_battle.player_focus;
  v_enemy_hp := v_battle.enemy_hp;
  v_enemy_max_hp := v_battle.enemy_max_hp;
  v_enemy_energy := v_battle.enemy_energy;
  v_enemy_max_energy := v_battle.enemy_max_energy;
  v_enemy_guard := v_battle.enemy_guard;
  v_enemy_focus := v_battle.enemy_focus;

  v_result := public.arena_attack_roll(
    v_player, v_enemy, p_action, v_player_energy, v_enemy_guard, v_player_focus,
    v_battle.modifier, v_battle.seed, v_turn, 'player'
  );

  v_heal := coalesce((v_result->>'heal')::integer, 0);
  if v_heal > 0 then
    v_player_hp := least(v_player_max_hp, v_player_hp + v_heal);
  end if;
  v_player_energy := least(
    v_player_max_energy,
    greatest(0, v_player_energy + coalesce((v_result->>'energyDelta')::integer, 0))
  );
  v_player_focus := coalesce((v_result->>'focus')::integer, v_player_focus);

  if (v_result->>'action') = 'block' then
    v_player_guard := true;
  else
    v_player_guard := false;
  end if;

  if coalesce((v_result->>'damage')::integer, 0) > 0 then
    v_enemy_hp := greatest(0, v_enemy_hp - (v_result->>'damage')::integer);
  end if;
  if (v_result->>'action') <> 'block' then
    v_enemy_guard := false;
  end if;

  v_event := jsonb_build_object(
    'turn', v_turn,
    'actor', 'player',
    'action', v_result->>'action',
    'outcome', v_result->>'outcome',
    'damage', coalesce((v_result->>'damage')::integer, 0),
    'heal', v_heal,
    'crit', coalesce((v_result->>'crit')::boolean, false),
    'blocked', coalesce((v_result->>'blocked')::boolean, false),
    'dodge', coalesce((v_result->>'dodge')::boolean, false),
    'counter', coalesce((v_result->>'counter')::boolean, false),
    'playerHp', v_player_hp,
    'enemyHp', v_enemy_hp,
    'playerEnergy', v_player_energy,
    'enemyEnergy', v_enemy_energy,
    'playerGuard', v_player_guard,
    'enemyGuard', v_enemy_guard,
    'playerFocus', v_player_focus,
    'enemyFocus', v_enemy_focus
  );
  v_events := v_battle.events || jsonb_build_array(v_event);

  if v_enemy_hp <= 0 then
    update public.arena_battles
    set turn = v_turn,
        player_hp = v_player_hp,
        player_energy = v_player_energy,
        player_guard = v_player_guard,
        player_focus = v_player_focus,
        enemy_hp = 0,
        enemy_energy = v_enemy_energy,
        enemy_guard = v_enemy_guard,
        enemy_focus = v_enemy_focus,
        events = v_events
    where id = p_battle_id;
    return public.arena_finish_battle(p_battle_id, true);
  end if;

  v_roll := public.arena_roll(v_battle.seed, v_turn, 'enemy:choice');
  if v_enemy_energy >= 35 and v_roll < 40 then
    v_enemy_action := 'heavy';
  elsif v_enemy_hp < (v_enemy_max_hp * 0.35) and v_enemy_energy >= 20 and v_roll < 65 then
    v_enemy_action := 'block';
  elsif v_enemy_energy < 25 and v_roll < 80 then
    v_enemy_action := 'focus';
  else
    v_enemy_action := 'strike';
  end if;

  v_result := public.arena_attack_roll(
    v_enemy, v_player, v_enemy_action, v_enemy_energy, v_player_guard, v_enemy_focus,
    v_battle.modifier, v_battle.seed, v_turn, 'enemy'
  );

  v_heal := coalesce((v_result->>'heal')::integer, 0);
  if v_heal > 0 then
    v_enemy_hp := least(v_enemy_max_hp, v_enemy_hp + v_heal);
  end if;
  v_enemy_energy := least(
    v_enemy_max_energy,
    greatest(0, v_enemy_energy + coalesce((v_result->>'energyDelta')::integer, 0))
  );
  v_enemy_focus := coalesce((v_result->>'focus')::integer, v_enemy_focus);

  if (v_result->>'action') = 'block' then
    v_enemy_guard := true;
  else
    v_enemy_guard := false;
  end if;

  if coalesce((v_result->>'damage')::integer, 0) > 0 then
    v_player_hp := greatest(0, v_player_hp - (v_result->>'damage')::integer);
  end if;
  if (v_result->>'action') <> 'block' then
    v_player_guard := false;
  end if;

  v_event := jsonb_build_object(
    'turn', v_turn,
    'actor', 'enemy',
    'action', v_result->>'action',
    'outcome', v_result->>'outcome',
    'damage', coalesce((v_result->>'damage')::integer, 0),
    'heal', v_heal,
    'crit', coalesce((v_result->>'crit')::boolean, false),
    'blocked', coalesce((v_result->>'blocked')::boolean, false),
    'dodge', coalesce((v_result->>'dodge')::boolean, false),
    'counter', coalesce((v_result->>'counter')::boolean, false),
    'playerHp', v_player_hp,
    'enemyHp', v_enemy_hp,
    'playerEnergy', v_player_energy,
    'enemyEnergy', v_enemy_energy,
    'playerGuard', v_player_guard,
    'enemyGuard', v_enemy_guard,
    'playerFocus', v_player_focus,
    'enemyFocus', v_enemy_focus
  );
  v_events := v_events || jsonb_build_array(v_event);

  update public.arena_battles
  set turn = v_turn,
      player_hp = v_player_hp,
      player_energy = v_player_energy,
      player_guard = v_player_guard,
      player_focus = v_player_focus,
      enemy_hp = v_enemy_hp,
      enemy_energy = v_enemy_energy,
      enemy_guard = v_enemy_guard,
      enemy_focus = v_enemy_focus,
      events = v_events
  where id = p_battle_id;

  if v_player_hp <= 0 then
    return public.arena_finish_battle(p_battle_id, false);
  end if;

  return public.arena_battle_state(p_battle_id);
end;
$$;

create or replace function public.arena_auto_resolve(p_battle_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_status text;
  v_i integer;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  for v_i in 1..80 loop
    select status into v_status
    from public.arena_battles
    where id = p_battle_id and user_id = v_uid;

    exit when v_status is null or v_status <> 'active';
    perform public.arena_battle_action(p_battle_id, 'strike');
  end loop;

  return public.arena_battle_state(p_battle_id);
end;
$$;

create or replace function public.arena_surrender_battle(p_battle_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  return public.arena_finish_battle(p_battle_id, false);
end;
$$;

create or replace function public.arena_history(p_limit integer default 10)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_limit integer := greatest(1, least(coalesce(p_limit, 10), 20));
  v_result jsonb;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', b.id,
    'status', b.status,
    'won', b.status = 'won',
    'opponentName', b.opponent_name,
    'opponentKind', b.opponent_kind,
    'isBoss', b.is_boss,
    'modifier', b.modifier,
    'turn', b.turn,
    'rewardCoins', b.reward_coins,
    'rewardPrestige', b.reward_prestige,
    'rewardXp', b.reward_xp,
    'rewardItem', b.reward_item,
    'ratingDelta', b.rating_delta,
    'ratingAfter', b.rating_after,
    'createdAt', b.created_at,
    'finishedAt', b.finished_at
  ) order by b.created_at desc), '[]'::jsonb)
  into v_result
  from (
    select *
    from public.arena_battles
    where user_id = v_uid and status in ('won', 'lost')
    order by created_at desc
    limit v_limit
  ) b;

  return v_result;
end;
$$;

create or replace function public.arena_rematch(p_battle_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_old public.arena_battles%rowtype;
  v_request text;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  select * into v_old
  from public.arena_battles
  where id = p_battle_id and user_id = v_uid;

  if v_old.id is null then
    raise exception 'battle_not_found' using errcode = 'P0001';
  end if;
  if v_old.status = 'active' then
    raise exception 'battle_in_progress' using errcode = 'P0001';
  end if;

  v_request := 'rematch:' || v_old.id::text || ':' || gen_random_uuid()::text;

  if v_old.is_boss then
    return public.arena_start_battle(null, null, true, v_request, v_old.id);
  elsif v_old.opponent_user_id is not null then
    return public.arena_start_battle(v_old.opponent_user_id, null, false, v_request, v_old.id);
  else
    return public.arena_start_battle(null, v_old.opponent_key, false, v_request, v_old.id);
  end if;
end;
$$;

revoke execute on function public.arena_roll(bigint, integer, text) from public, anon, authenticated;
revoke execute on function public.arena_attack_roll(jsonb, jsonb, text, integer, boolean, integer, text, bigint, integer, text) from public, anon, authenticated;
revoke execute on function public.arena_finish_battle(uuid, boolean) from public, anon, authenticated;
revoke execute on function public.arena_start_battle(uuid, text, boolean, text, uuid) from public, anon;
revoke execute on function public.arena_battle_state(uuid) from public, anon;
revoke execute on function public.arena_battle_action(uuid, text) from public, anon;
revoke execute on function public.arena_auto_resolve(uuid) from public, anon;
revoke execute on function public.arena_surrender_battle(uuid) from public, anon;
revoke execute on function public.arena_history(integer) from public, anon;
revoke execute on function public.arena_rematch(uuid) from public, anon;

grant execute on function public.arena_start_battle(uuid, text, boolean, text, uuid) to authenticated;
grant execute on function public.arena_battle_state(uuid) to authenticated;
grant execute on function public.arena_battle_action(uuid, text) to authenticated;
grant execute on function public.arena_auto_resolve(uuid) to authenticated;
grant execute on function public.arena_surrender_battle(uuid) to authenticated;
grant execute on function public.arena_history(integer) to authenticated;
grant execute on function public.arena_rematch(uuid) to authenticated;
