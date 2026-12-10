-- FitQuest - Arena progression, scouting, shop and quests
-- Everything here is server-side: matchmaking, division ranking, titles,
-- season claims and weekly arena quests.

create or replace function public.arena_leaderboard(p_division text default null)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_division text;
  v_result jsonb;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  perform public.arena_sync_profile();

  insert into public.arena_profiles (user_id)
  select id from public.profiles
  on conflict (user_id) do nothing;

  v_division := coalesce(p_division, (select division from public.arena_profiles where user_id = v_uid), 'bronze');
  if v_division not in ('bronze', 'silver', 'gold', 'platinum', 'diamond', 'master') then
    v_division := 'bronze';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'rank', s.rank,
    'userId', s.user_id,
    'username', s.username,
    'rating', s.rating,
    'division', s.division,
    'titleKey', s.title_key,
    'titlePl', s.title_pl,
    'titleEn', s.title_en,
    'seasonWins', s.season_wins,
    'seasonLosses', s.season_losses,
    'streak', s.streak,
    'isMe', s.user_id = v_uid
  ) order by s.rank), '[]'::jsonb)
  into v_result
  from (
    select
      row_number() over (order by ap.rating desc, ap.season_wins desc, p.username) as rank,
      p.id as user_id,
      p.username,
      ap.rating,
      ap.division,
      ap.title_key,
      si.title_pl,
      si.title_en,
      ap.season_wins,
      ap.season_losses,
      ap.streak
    from public.arena_profiles ap
    join public.profiles p on p.id = ap.user_id
    left join public.arena_shop_items si on si.key = ap.title_key
    where ap.division = v_division
    order by ap.rating desc, ap.season_wins desc, p.username
    limit 20
  ) s;

  return v_result;
end;
$$;

create or replace function public.arena_shop()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_coins integer;
  v_division text;
  v_result jsonb;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  perform public.arena_sync_profile();
  select coins into v_coins from public.profiles where id = v_uid;
  select division into v_division from public.arena_profiles where user_id = v_uid;

  select coalesce(jsonb_agg(jsonb_build_object(
    'key', si.key,
    'titlePl', si.title_pl,
    'titleEn', si.title_en,
    'descriptionPl', si.description_pl,
    'descriptionEn', si.description_en,
    'cost', si.cost,
    'minDivision', si.min_division,
    'owned', exists (
      select 1 from public.arena_purchases ap
      where ap.user_id = v_uid and ap.item_key = si.key
    ),
    'canAfford', coalesce(v_coins, 0) >= si.cost,
    'divisionOk', public.arena_division_order(coalesce(v_division, 'bronze')) >= public.arena_division_order(si.min_division)
  ) order by si.cost), '[]'::jsonb)
  into v_result
  from public.arena_shop_items si;

  return v_result;
end;
$$;

create or replace function public.arena_quests()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_week date := public.arena_week_start();
  v_wins integer := 0;
  v_plays integer := 0;
  v_streak integer := 0;
  v_boss boolean := false;
  v_win_claim text := 'quest:win3:' || v_week::text;
  v_streak_claim text := 'quest:streak3:' || v_week::text;
  v_play_claim text := 'quest:play5:' || v_week::text;
  v_boss_claim text := 'quest:boss:' || v_week::text;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  select
    count(*) filter (where status = 'won')::integer,
    count(*) filter (where status in ('won', 'lost'))::integer
  into v_wins, v_plays
  from public.arena_battles
  where user_id = v_uid
    and created_at >= v_week::timestamptz;

  select weekly_best_streak into v_streak
  from public.arena_profiles
  where user_id = v_uid;
  v_streak := coalesce(v_streak, 0);

  v_boss := exists (
    select 1 from public.arena_battles
    where user_id = v_uid
      and is_boss
      and status = 'won'
      and created_at >= v_week::timestamptz
  );

  return jsonb_build_array(
    jsonb_build_object(
      'key', 'win3',
      'progress', least(v_wins, 3),
      'target', 3,
      'claimed', exists (select 1 from public.arena_reward_claims where user_id = v_uid and claim_key = v_win_claim),
      'rewardCoins', 120,
      'rewardXp', 100,
      'rewardItem', null
    ),
    jsonb_build_object(
      'key', 'streak3',
      'progress', least(v_streak, 3),
      'target', 3,
      'claimed', exists (select 1 from public.arena_reward_claims where user_id = v_uid and claim_key = v_streak_claim),
      'rewardCoins', 150,
      'rewardXp', 120,
      'rewardItem', null
    ),
    jsonb_build_object(
      'key', 'play5',
      'progress', least(v_plays, 5),
      'target', 5,
      'claimed', exists (select 1 from public.arena_reward_claims where user_id = v_uid and claim_key = v_play_claim),
      'rewardCoins', 100,
      'rewardXp', 80,
      'rewardItem', null
    ),
    jsonb_build_object(
      'key', 'boss',
      'progress', case when v_boss then 1 else 0 end,
      'target', 1,
      'claimed', exists (select 1 from public.arena_reward_claims where user_id = v_uid and claim_key = v_boss_claim),
      'rewardCoins', 250,
      'rewardXp', 200,
      'rewardItem', 'Epic'
    )
  );
end;
$$;

create or replace function public.arena_claim_quest(p_key text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_week date := public.arena_week_start();
  v_quest jsonb;
  v_progress integer;
  v_target integer;
  v_claimed boolean;
  v_coins integer;
  v_xp integer;
  v_item_rarity text;
  v_claim_key text;
  v_item jsonb;
  v_inserted integer;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;
  if p_key not in ('win3', 'streak3', 'play5', 'boss') then
    raise exception 'invalid_quest' using errcode = 'P0001';
  end if;

  perform public.arena_sync_profile();

  select q into v_quest
  from jsonb_array_elements(public.arena_quests()) q
  where q->>'key' = p_key;

  if v_quest is null then
    raise exception 'invalid_quest' using errcode = 'P0001';
  end if;

  v_progress := coalesce((v_quest->>'progress')::integer, 0);
  v_target := coalesce((v_quest->>'target')::integer, 1);
  v_claimed := coalesce((v_quest->>'claimed')::boolean, false);
  if v_claimed then
    return jsonb_build_object('alreadyClaimed', true, 'quests', public.arena_quests());
  end if;
  if v_progress < v_target then
    raise exception 'quest_not_complete' using errcode = 'P0001';
  end if;

  v_coins := coalesce((v_quest->>'rewardCoins')::integer, 0);
  v_xp := coalesce((v_quest->>'rewardXp')::integer, 0);
  v_item_rarity := v_quest->>'rewardItem';
  v_claim_key := 'quest:' || p_key || ':' || v_week::text;

  insert into public.arena_reward_claims (user_id, claim_key, coins, xp)
  values (v_uid, v_claim_key, v_coins, v_xp)
  on conflict (user_id, claim_key) do nothing;
  get diagnostics v_inserted = row_count;

  if v_inserted = 0 then
    return jsonb_build_object('alreadyClaimed', true, 'quests', public.arena_quests());
  end if;

  if v_item_rarity in ('Common', 'Rare', 'Epic', 'Legendary') then
    v_item := public.arena_grant_item(v_uid, v_item_rarity);
  end if;

  perform public.apply_profile_reward(v_uid, v_coins, v_xp);

  return jsonb_build_object(
    'alreadyClaimed', false,
    'coins', v_coins,
    'xp', v_xp,
    'item', v_item,
    'quests', public.arena_quests()
  );
end;
$$;

create or replace function public.arena_buy(p_key text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_item public.arena_shop_items%rowtype;
  v_coins integer;
  v_division text;
  v_owned boolean;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  perform public.arena_sync_profile();
  select * into v_item from public.arena_shop_items where key = p_key;
  if v_item.key is null then
    raise exception 'shop_item_not_found' using errcode = 'P0001';
  end if;

  select division into v_division from public.arena_profiles where user_id = v_uid;
  if public.arena_division_order(coalesce(v_division, 'bronze')) < public.arena_division_order(v_item.min_division) then
    raise exception 'division_too_low' using errcode = 'P0001';
  end if;

  select exists (
    select 1 from public.arena_purchases where user_id = v_uid and item_key = p_key
  ) into v_owned;
  if v_owned then
    raise exception 'already_owned' using errcode = 'P0001';
  end if;

  update public.profiles
  set coins = coins - v_item.cost,
      updated_at = now()
  where id = v_uid and coins >= v_item.cost
  returning coins into v_coins;

  if v_coins is null then
    raise exception 'insufficient_coins' using errcode = 'P0001';
  end if;

  insert into public.arena_purchases (user_id, item_key)
  values (v_uid, p_key)
  on conflict (user_id, item_key) do nothing;

  update public.arena_profiles
  set unlocked_titles = case
        when p_key = any(unlocked_titles) then unlocked_titles
        else array_append(unlocked_titles, p_key)
      end,
      title_key = coalesce(title_key, p_key),
      updated_at = now()
  where user_id = v_uid;

  return jsonb_build_object(
    'ok', true,
    'coins', v_coins,
    'titleKey', (select title_key from public.arena_profiles where user_id = v_uid),
    'shop', public.arena_shop()
  );
end;
$$;

create or replace function public.arena_set_title(p_title_key text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_key text := nullif(trim(p_title_key), '');
  v_unlocked text[];
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  perform public.arena_sync_profile();

  select unlocked_titles into v_unlocked
  from public.arena_profiles
  where user_id = v_uid;

  if v_key is not null and (
    not exists (select 1 from public.arena_shop_items where key = v_key)
    or not (v_key = any(coalesce(v_unlocked, '{}'::text[])))
  ) then
    raise exception 'title_not_unlocked' using errcode = 'P0001';
  end if;

  update public.arena_profiles
  set title_key = v_key,
      updated_at = now()
  where user_id = v_uid;

  return jsonb_build_object('ok', true, 'titleKey', v_key);
end;
$$;

create or replace function public.arena_claim_season(p_season_id text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_history public.arena_season_history%rowtype;
  v_coins integer;
  v_item_rarity text;
  v_item jsonb;
  v_inserted integer;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  perform public.arena_sync_profile();

  select * into v_history
  from public.arena_season_history
  where user_id = v_uid and season_id = p_season_id;

  if v_history.user_id is null then
    raise exception 'season_not_found' using errcode = 'P0001';
  end if;
  if v_history.reward_claimed then
    return jsonb_build_object('alreadyClaimed', true, 'seasonId', p_season_id);
  end if;

  v_coins := case v_history.division
    when 'master' then 1200
    when 'diamond' then 800
    when 'platinum' then 550
    when 'gold' then 350
    when 'silver' then 200
    else 100
  end;
  v_item_rarity := case
    when v_history.division = 'master' then 'Legendary'
    when v_history.division in ('diamond', 'platinum') then 'Epic'
    when v_history.division = 'gold' then 'Rare'
    else null
  end;

  insert into public.arena_reward_claims (user_id, claim_key, coins, xp)
  values (v_uid, 'season:' || p_season_id, v_coins, 0)
  on conflict (user_id, claim_key) do nothing;
  get diagnostics v_inserted = row_count;

  if v_inserted = 0 then
    return jsonb_build_object('alreadyClaimed', true, 'seasonId', p_season_id);
  end if;

  if v_item_rarity is not null then
    v_item := public.arena_grant_item(v_uid, v_item_rarity);
  end if;

  perform public.apply_profile_reward(v_uid, v_coins, 0);

  update public.arena_season_history
  set reward_claimed = true
  where user_id = v_uid and season_id = p_season_id;

  return jsonb_build_object(
    'alreadyClaimed', false,
    'seasonId', p_season_id,
    'division', v_history.division,
    'coins', v_coins,
    'item', v_item
  );
end;
$$;

create or replace function public.arena_state()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.arena_profiles%rowtype;
  v_coins integer := 0;
  v_prestige integer := 0;
  v_title_pl text;
  v_title_en text;
  v_claimable jsonb := '[]'::jsonb;
  v_active jsonb;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  perform public.arena_sync_profile();
  perform public.arena_publish_snapshot();

  select * into v_profile from public.arena_profiles where user_id = v_uid;
  select coins, prestige into v_coins, v_prestige from public.profiles where id = v_uid;
  select title_pl, title_en into v_title_pl, v_title_en
  from public.arena_shop_items where key = v_profile.title_key;

  select coalesce(jsonb_agg(jsonb_build_object(
    'seasonId', h.season_id,
    'division', h.division,
    'rating', h.rating,
    'wins', h.wins,
    'losses', h.losses,
    'rank', h.rank
  ) order by h.season_id desc), '[]'::jsonb)
  into v_claimable
  from public.arena_season_history h
  where h.user_id = v_uid and not h.reward_claimed;

  select public.arena_battle_state(id) into v_active
  from public.arena_battles
  where user_id = v_uid and status = 'active'
  order by created_at desc
  limit 1;

  return jsonb_build_object(
    'profile', jsonb_build_object(
      'rating', v_profile.rating,
      'division', v_profile.division,
      'titleKey', v_profile.title_key,
      'titlePl', v_title_pl,
      'titleEn', v_title_en,
      'fightsLeft', v_profile.fights_left,
      'maxFights', 5,
      'streak', v_profile.streak,
      'bestStreak', v_profile.best_streak,
      'weeklyWins', v_profile.weekly_wins,
      'weeklyLosses', v_profile.weekly_losses,
      'weeklyBestStreak', v_profile.weekly_best_streak,
      'seasonWins', v_profile.season_wins,
      'seasonLosses', v_profile.season_losses,
      'divisionChange', case
        when v_profile.division_changed_at > now() - interval '7 days' then v_profile.division_change
        else null
      end,
      'divisionChangedAt', v_profile.division_changed_at,
      'coins', coalesce(v_coins, 0),
      'prestige', coalesce(v_prestige, 0)
    ),
    'snapshot', public.arena_build_snapshot(v_uid),
    'modifier', public.arena_daily_modifier(),
    'season', jsonb_build_object(
      'id', v_profile.season_id,
      'endsAt', (date_trunc('month', public.arena_today()) + interval '1 month - 1 day')::date,
      'wins', v_profile.season_wins,
      'losses', v_profile.season_losses,
      'claimable', v_claimable
    ),
    'leaderboard', public.arena_leaderboard(v_profile.division),
    'quests', public.arena_quests(),
    'shop', public.arena_shop(),
    'activeBattle', v_active
  );
end;
$$;

create or replace function public.arena_scout()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_me jsonb;
  v_power integer;
  v_rating integer;
  v_players jsonb := '[]'::jsonb;
  v_bot_keys text[] := array['iron', 'storm', 'viper', 'titan', 'ghost', 'ember'];
  v_boss_defeated boolean;
  v_i integer;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  perform public.arena_sync_profile();
  insert into public.arena_profiles (user_id)
  select id from public.profiles where id <> v_uid
  on conflict (user_id) do nothing;

  insert into public.arena_snapshots (user_id, snapshot, updated_at)
  select p.id, public.arena_build_snapshot(p.id), now()
  from public.profiles p
  where p.id <> v_uid
  on conflict (user_id) do update
    set snapshot = excluded.snapshot,
        updated_at = now();

  v_me := public.arena_build_snapshot(v_uid);
  v_power := coalesce((v_me->>'power')::integer, 6);
  v_rating := coalesce((v_me->>'rating')::integer, 1000);

  select coalesce(jsonb_agg(s.snap order by s.distance), '[]'::jsonb)
  into v_players
  from (
    select
      public.arena_build_snapshot(p.id) as snap,
      abs(ap.rating - v_rating) as distance
    from public.profiles p
    join public.arena_profiles ap on ap.user_id = p.id
    where p.id <> v_uid
    order by abs(ap.rating - v_rating), random()
    limit 4
  ) s;

  for v_i in 1..array_length(v_bot_keys, 1) loop
    exit when jsonb_array_length(v_players) >= 6;
    v_players := v_players || jsonb_build_array(public.arena_bot_snapshot(v_bot_keys[v_i], v_power));
  end loop;

  v_boss_defeated := exists (
    select 1 from public.arena_battles
    where user_id = v_uid
      and is_boss
      and status = 'won'
      and created_at >= public.arena_week_start()::timestamptz
  );

  return jsonb_build_object(
    'players', v_players,
    'boss', case when v_boss_defeated then null else public.arena_boss_snapshot(v_power) end,
    'bossDefeated', v_boss_defeated,
    'modifier', public.arena_daily_modifier()
  );
end;
$$;

revoke execute on function public.arena_leaderboard(text) from public, anon;
revoke execute on function public.arena_shop() from public, anon;
revoke execute on function public.arena_quests() from public, anon;
revoke execute on function public.arena_claim_quest(text) from public, anon;
revoke execute on function public.arena_buy(text) from public, anon;
revoke execute on function public.arena_set_title(text) from public, anon;
revoke execute on function public.arena_claim_season(text) from public, anon;
revoke execute on function public.arena_state() from public, anon;
revoke execute on function public.arena_scout() from public, anon;

grant execute on function public.arena_leaderboard(text) to authenticated;
grant execute on function public.arena_shop() to authenticated;
grant execute on function public.arena_quests() to authenticated;
grant execute on function public.arena_claim_quest(text) to authenticated;
grant execute on function public.arena_buy(text) to authenticated;
grant execute on function public.arena_set_title(text) to authenticated;
grant execute on function public.arena_claim_season(text) to authenticated;
grant execute on function public.arena_state() to authenticated;
grant execute on function public.arena_scout() to authenticated;
