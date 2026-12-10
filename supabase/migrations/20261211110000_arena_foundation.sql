-- FitQuest - Arena foundation
-- Snapshots, arena profile, seasons, shop catalog and server-side helpers.
-- Safe to run multiple times. No existing gameplay data is deleted.

create table if not exists public.arena_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  rating integer not null default 1000,
  division text not null default 'bronze'
    check (division in ('bronze', 'silver', 'gold', 'platinum', 'diamond', 'master')),
  season_id text not null default to_char((now() at time zone 'Europe/Warsaw'), 'YYYY-MM'),
  week_start date not null default (date_trunc('week', (now() at time zone 'Europe/Warsaw')))::date,
  weekly_wins integer not null default 0,
  weekly_losses integer not null default 0,
  weekly_best_streak integer not null default 0,
  season_wins integer not null default 0,
  season_losses integer not null default 0,
  streak integer not null default 0,
  best_streak integer not null default 0,
  fights_left integer not null default 5,
  fights_date date not null default ((now() at time zone 'Europe/Warsaw')::date),
  last_daily_bonus date,
  title_key text,
  unlocked_titles text[] not null default '{}',
  division_change text check (division_change in ('promoted', 'demoted') or division_change is null),
  division_changed_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.arena_profiles enable row level security;

drop policy if exists "Users can view own arena profile" on public.arena_profiles;
create policy "Users can view own arena profile"
  on public.arena_profiles for select
  to authenticated
  using ((select auth.uid()) = user_id);

create table if not exists public.arena_snapshots (
  user_id uuid primary key references auth.users(id) on delete cascade,
  snapshot jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.arena_snapshots enable row level security;

drop policy if exists "Users can view own arena snapshot" on public.arena_snapshots;
create policy "Users can view own arena snapshot"
  on public.arena_snapshots for select
  to authenticated
  using ((select auth.uid()) = user_id);

create table if not exists public.arena_season_history (
  user_id uuid not null references auth.users(id) on delete cascade,
  season_id text not null,
  division text not null,
  rating integer not null,
  wins integer not null default 0,
  losses integer not null default 0,
  rank integer,
  reward_claimed boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, season_id)
);

alter table public.arena_season_history enable row level security;

drop policy if exists "Users can view own arena season history" on public.arena_season_history;
create policy "Users can view own arena season history"
  on public.arena_season_history for select
  to authenticated
  using ((select auth.uid()) = user_id);

create table if not exists public.arena_shop_items (
  key text primary key,
  title_pl text not null,
  title_en text not null,
  description_pl text not null default '',
  description_en text not null default '',
  cost integer not null check (cost > 0),
  min_division text not null default 'bronze'
    check (min_division in ('bronze', 'silver', 'gold', 'platinum', 'diamond', 'master'))
);

alter table public.arena_shop_items enable row level security;

drop policy if exists "Authenticated users can view arena shop" on public.arena_shop_items;
create policy "Authenticated users can view arena shop"
  on public.arena_shop_items for select
  to authenticated
  using (true);

insert into public.arena_shop_items (key, title_pl, title_en, description_pl, description_en, cost, min_division) values
  ('sand_novice', 'Piaskowy Nowicjusz', 'Sand Novice', 'Pierwszy tytuł zdobyty na piasku Koloseum.', 'The first title earned on the Colosseum sand.', 150, 'bronze'),
  ('colosseum_veteran', 'Weteran Koloseum', 'Colosseum Veteran', 'Dla tych, którzy przetrwali więcej niż jeden sezon.', 'For those who survived more than one season.', 500, 'silver'),
  ('iron_gladiator', 'Żelazny Gladiator', 'Iron Gladiator', 'Tytuł dla zawodników o stalowej gardzie.', 'A title for fighters with a steel guard.', 800, 'gold'),
  ('arena_champion', 'Mistrz Areny', 'Arena Champion', 'Tytuł mistrza jednej z aren FitQuest.', 'Champion title of a FitQuest arena.', 1200, 'platinum'),
  ('warden_slayer', 'Pogromca Strażnika', 'Warden Slayer', 'Zdobyty przez pokonanie tygodniowego bossa.', 'Earned by defeating the weekly boss.', 2000, 'diamond'),
  ('sand_legend', 'Legenda Piasku', 'Legend of the Sand', 'Najwyższy tytuł areny. Sam piasek zna Twoje imię.', 'The highest arena title. The sand itself knows your name.', 2500, 'master')
on conflict (key) do update set
  title_pl = excluded.title_pl,
  title_en = excluded.title_en,
  description_pl = excluded.description_pl,
  description_en = excluded.description_en,
  cost = excluded.cost,
  min_division = excluded.min_division;

create table if not exists public.arena_purchases (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_key text not null references public.arena_shop_items(key) on delete cascade,
  purchased_at timestamptz not null default now(),
  primary key (user_id, item_key)
);

alter table public.arena_purchases enable row level security;

drop policy if exists "Users can view own arena purchases" on public.arena_purchases;
create policy "Users can view own arena purchases"
  on public.arena_purchases for select
  to authenticated
  using ((select auth.uid()) = user_id);

create table if not exists public.arena_reward_claims (
  user_id uuid not null references auth.users(id) on delete cascade,
  claim_key text not null,
  coins integer not null default 0,
  xp integer not null default 0,
  item jsonb,
  created_at timestamptz not null default now(),
  primary key (user_id, claim_key)
);

alter table public.arena_reward_claims enable row level security;

drop policy if exists "Users can view own arena reward claims" on public.arena_reward_claims;
create policy "Users can view own arena reward claims"
  on public.arena_reward_claims for select
  to authenticated
  using ((select auth.uid()) = user_id);

create index if not exists arena_season_history_user_idx on public.arena_season_history (user_id, season_id desc);
create index if not exists arena_profiles_division_idx on public.arena_profiles (division, rating desc);

-- ——— Date helpers ———

create or replace function public.arena_today()
returns date
language sql
stable
as $$
  select (now() at time zone 'Europe/Warsaw')::date;
$$;

create or replace function public.arena_week_start()
returns date
language sql
stable
as $$
  select (date_trunc('week', (now() at time zone 'Europe/Warsaw')))::date;
$$;

create or replace function public.arena_season_id()
returns text
language sql
stable
as $$
  select to_char((now() at time zone 'Europe/Warsaw'), 'YYYY-MM');
$$;

create or replace function public.arena_division_order(p_division text)
returns integer
language sql
immutable
as $$
  select case p_division
    when 'bronze' then 1
    when 'silver' then 2
    when 'gold' then 3
    when 'platinum' then 4
    when 'diamond' then 5
    when 'master' then 6
    else 1
  end;
$$;

create or replace function public.arena_division_for_rating(p_rating integer)
returns text
language sql
immutable
as $$
  select case
    when coalesce(p_rating, 1000) >= 2100 then 'master'
    when coalesce(p_rating, 1000) >= 1800 then 'diamond'
    when coalesce(p_rating, 1000) >= 1500 then 'platinum'
    when coalesce(p_rating, 1000) >= 1200 then 'gold'
    when coalesce(p_rating, 1000) >= 900 then 'silver'
    else 'bronze'
  end;
$$;

create or replace function public.arena_next_division(p_division text)
returns text
language sql
immutable
as $$
  select case p_division
    when 'bronze' then 'silver'
    when 'silver' then 'gold'
    when 'gold' then 'platinum'
    when 'platinum' then 'diamond'
    when 'diamond' then 'master'
    else 'master'
  end;
$$;

create or replace function public.arena_previous_division(p_division text)
returns text
language sql
immutable
as $$
  select case p_division
    when 'master' then 'diamond'
    when 'diamond' then 'platinum'
    when 'platinum' then 'gold'
    when 'gold' then 'silver'
    when 'silver' then 'bronze'
    else 'bronze'
  end;
$$;

-- ——— Deterministic daily modifier ———

create or replace function public.arena_modifier_by_key(p_key text)
returns jsonb
language sql
immutable
as $$
  select case coalesce(p_key, 'standard')
    when 'crit' then jsonb_build_object(
      'key', 'crit', 'namePl', 'Dzień Krytyków', 'nameEn', 'Critical Day',
      'descPl', 'Obie strony mają +15% szansy na cios krytyczny.',
      'descEn', 'Both fighters gain +15% critical chance.'
    )
    when 'iron' then jsonb_build_object(
      'key', 'iron', 'namePl', 'Żelazna Garda', 'nameEn', 'Iron Guard',
      'descPl', 'Pancerz obu stron jest o 30% skuteczniejszy.',
      'descEn', 'Armor on both sides is 30% more effective.'
    )
    when 'no_heal' then jsonb_build_object(
      'key', 'no_heal', 'namePl', 'Brak Lecznic', 'nameEn', 'No Medics',
      'descPl', 'Skupienie nie leczy, ale daje więcej energii.',
      'descEn', 'Focus no longer heals, but grants more energy.'
    )
    when 'energy' then jsonb_build_object(
      'key', 'energy', 'namePl', 'Błysk Energii', 'nameEn', 'Energy Surge',
      'descPl', 'Obie strony zaczynają walkę z +25 energii.',
      'descEn', 'Both fighters start with +25 energy.'
    )
    when 'blood' then jsonb_build_object(
      'key', 'blood', 'namePl', 'Żądza Krwi', 'nameEn', 'Bloodlust',
      'descPl', 'Obrażenia rosną o 15%, ale pancerz spada o 10%.',
      'descEn', 'Damage is up 15%, but armor is down 10%.'
    )
    when 'weekend' then jsonb_build_object(
      'key', 'weekend', 'namePl', 'Weekend Areny', 'nameEn', 'Arena Weekend',
      'descPl', 'Nagrody z walk są zwiększone o 25%.',
      'descEn', 'Battle rewards are increased by 25%.'
    )
    else jsonb_build_object(
      'key', 'standard', 'namePl', 'Otwarty Piasek', 'nameEn', 'Open Sand',
      'descPl', 'Brak modyfikatora. Czysta walka na piasku.',
      'descEn', 'No modifier. A clean fight on the sand.'
    )
  end;
$$;

create or replace function public.arena_daily_modifier()
returns jsonb
language plpgsql
stable
as $$
declare
  v_keys text[] := array['standard', 'crit', 'iron', 'no_heal', 'energy', 'blood'];
  v_index integer;
  v_isodow integer;
begin
  v_isodow := extract(isodow from public.arena_today())::integer;
  if v_isodow in (6, 7) then
    return public.arena_modifier_by_key('weekend');
  end if;
  v_index := (abs(hashtextextended(public.arena_today()::text, 0)) % 6)::integer + 1;
  return public.arena_modifier_by_key(v_keys[v_index]);
end;
$$;

-- ——— Snapshot ———

create or replace function public.arena_build_snapshot(p_user uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_name text;
  v_hero_icon text;
  v_hero_color text;
  v_core integer := 1;
  v_arms integer := 1;
  v_legs integer := 1;
  v_chest integer := 1;
  v_shoulders integer := 1;
  v_back integer := 1;
  v_hp_bonus integer := 0;
  v_damage_bonus integer := 0;
  v_armor_bonus integer := 0;
  v_dodge_bonus integer := 0;
  v_crit_bonus integer := 0;
  v_energy_bonus integer := 0;
  v_total integer;
  v_main text;
  v_rating integer := 1000;
  v_division text;
  v_title_key text;
  v_title_pl text;
  v_title_en text;
  v_recent jsonb := '[]'::jsonb;
begin
  select username, hero_icon, hero_color
  into v_name, v_hero_icon, v_hero_color
  from public.profiles where id = p_user;
  if v_name is null then
    return null;
  end if;

  select
    coalesce(max(level) filter (where muscle_name = 'Core'), 1),
    coalesce(max(level) filter (where muscle_name = 'Arms'), 1),
    coalesce(max(level) filter (where muscle_name = 'Legs'), 1),
    coalesce(max(level) filter (where muscle_name = 'Chest'), 1),
    coalesce(max(level) filter (where muscle_name = 'Shoulders'), 1),
    coalesce(max(level) filter (where muscle_name = 'Back'), 1)
  into v_core, v_arms, v_legs, v_chest, v_shoulders, v_back
  from public.muscle_stats
  where user_id = p_user;

  select
    coalesce(sum(i.stat_boost_value) filter (where i.stat_boost_stat = 'HP'), 0)::integer,
    coalesce(sum(i.stat_boost_value) filter (where i.stat_boost_stat = 'Damage'), 0)::integer,
    coalesce(sum(i.stat_boost_value) filter (where i.stat_boost_stat = 'Armor'), 0)::integer,
    coalesce(sum(i.stat_boost_value) filter (where i.stat_boost_stat = 'Dodge'), 0)::integer,
    coalesce(sum(i.stat_boost_value) filter (where i.stat_boost_stat = 'Crit'), 0)::integer,
    coalesce(sum(i.stat_boost_value) filter (where i.stat_boost_stat = 'Energy'), 0)::integer
  into v_hp_bonus, v_damage_bonus, v_armor_bonus, v_dodge_bonus, v_crit_bonus, v_energy_bonus
  from public.equipped_items e
  join public.inventory i
    on i.id in (e.weapon_id, e.armor_id, e.accessory_id)
  where e.user_id = p_user;

  select ap.rating, ap.division, ap.title_key
  into v_rating, v_division, v_title_key
  from public.arena_profiles ap
  where ap.user_id = p_user;

  v_rating := coalesce(v_rating, 1000);
  v_division := coalesce(v_division, public.arena_division_for_rating(v_rating));

  select si.title_pl, si.title_en
  into v_title_pl, v_title_en
  from public.arena_shop_items si
  where si.key = v_title_key;

  select muscle_name into v_main
  from public.muscle_stats
  where user_id = p_user
  order by level desc, muscle_name
  limit 1;
  v_main := coalesce(v_main, 'Core');

  v_total := v_core + v_arms + v_legs + v_chest + v_shoulders + v_back;

  select coalesce(jsonb_agg(jsonb_build_object(
    'result', case when b.status = 'won' then 'won' else 'lost' end,
    'opponent', b.opponent_name,
    'at', b.finished_at
  ) order by b.finished_at desc), '[]'::jsonb)
  into v_recent
  from (
    select status, opponent_name, finished_at
    from public.arena_battles
    where user_id = p_user
      and status in ('won', 'lost')
      and finished_at is not null
    order by finished_at desc
    limit 3
  ) b;

  return jsonb_build_object(
    'userId', p_user::text,
    'name', v_name,
    'namePl', v_name,
    'nameEn', v_name,
    'heroIcon', v_hero_icon,
    'heroColor', v_hero_color,
    'titleKey', v_title_key,
    'titlePl', v_title_pl,
    'titleEn', v_title_en,
    'division', v_division,
    'rating', v_rating,
    'power', v_total,
    'mainStat', v_main,
    'hp', 100 + (v_core * 10) + v_hp_bonus,
    'maxHp', 100 + (v_core * 10) + v_hp_bonus,
    'energy', 50 + (v_back * 5) + v_energy_bonus,
    'maxEnergy', 50 + (v_back * 5) + v_energy_bonus,
    'damage', 10 + (v_arms * 2) + v_damage_bonus,
    'armor', v_chest + v_armor_bonus,
    'dodge', least(60, (v_legs * 0.5) + v_dodge_bonus),
    'crit', least(60, (v_shoulders * 0.5) + v_crit_bonus),
    'kind', 'player',
    'rewardMultiplier', 1.0,
    'recent', v_recent
  );
end;
$$;

create or replace function public.arena_ensure_profile(p_user uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.arena_profiles (user_id)
  values (p_user)
  on conflict (user_id) do nothing;
end;
$$;

create or replace function public.arena_publish_snapshot()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_snapshot jsonb;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  perform public.arena_ensure_profile(v_uid);
  v_snapshot := public.arena_build_snapshot(v_uid);

  insert into public.arena_snapshots (user_id, snapshot, updated_at)
  values (v_uid, v_snapshot, now())
  on conflict (user_id) do update
    set snapshot = excluded.snapshot,
        updated_at = now();

  return v_snapshot;
end;
$$;

-- ——— Weekly promotion / relegation and monthly seasons ———

create or replace function public.arena_sync_profile()
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_today date := public.arena_today();
  v_week date := public.arena_week_start();
  v_season text := public.arena_season_id();
  v_profile public.arena_profiles%rowtype;
  v_new_division text;
  v_change text;
  v_rank integer;
  v_net integer;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  perform public.arena_ensure_profile(v_uid);
  select * into v_profile
  from public.arena_profiles
  where user_id = v_uid
  for update;

  if v_profile.fights_date is distinct from v_today then
    update public.arena_profiles
    set fights_left = 5,
        fights_date = v_today,
        updated_at = now()
    where user_id = v_uid;
  end if;

  if v_profile.week_start is distinct from v_week then
    v_new_division := v_profile.division;
    v_change := null;
    v_net := v_profile.weekly_wins - v_profile.weekly_losses;

    if v_net >= 3 and v_profile.division <> 'master' then
      v_new_division := public.arena_next_division(v_profile.division);
      v_change := 'promoted';
    elsif v_net <= -3 and v_profile.division <> 'bronze' then
      v_new_division := public.arena_previous_division(v_profile.division);
      v_change := 'demoted';
    end if;

    update public.arena_profiles
    set week_start = v_week,
        weekly_wins = 0,
        weekly_losses = 0,
        weekly_best_streak = 0,
        division = v_new_division,
        division_change = v_change,
        division_changed_at = case when v_change is not null then now() else null end,
        updated_at = now()
    where user_id = v_uid;

    select * into v_profile from public.arena_profiles where user_id = v_uid;
  end if;

  if v_profile.season_id is distinct from v_season then
    select count(*) + 1 into v_rank
    from public.arena_profiles
    where season_id = v_profile.season_id
      and rating > v_profile.rating;

    insert into public.arena_season_history (
      user_id, season_id, division, rating, wins, losses, rank
    ) values (
      v_uid, v_profile.season_id, v_profile.division, v_profile.rating,
      v_profile.season_wins, v_profile.season_losses, v_rank
    )
    on conflict (user_id, season_id) do nothing;

    update public.arena_profiles
    set season_id = v_season,
        season_wins = 0,
        season_losses = 0,
        rating = greatest(800, round((rating + 1000) / 2.0)::integer),
        updated_at = now()
    where user_id = v_uid;
  end if;
end;
$$;

-- ——— Server-generated item rewards ———

create or replace function public.arena_grant_item(p_user uuid, p_rarity text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_rarity text := case
    when p_rarity in ('Common', 'Rare', 'Epic', 'Legendary') then p_rarity
    else 'Rare'
  end;
  v_roll integer := floor(random() * 12)::integer;
  v_name text;
  v_type text;
  v_stat text;
  v_value integer;
  v_prefix text;
  v_item_id text := gen_random_uuid()::text;
  v_item jsonb;
begin
  case v_roll
    when 0 then v_name := 'Miecz'; v_type := 'weapon'; v_stat := 'Damage';
    when 1 then v_name := 'Kastet'; v_type := 'weapon'; v_stat := 'Crit';
    when 2 then v_name := 'Topór'; v_type := 'weapon'; v_stat := 'Damage';
    when 3 then v_name := 'Sztylet'; v_type := 'weapon'; v_stat := 'Dodge';
    when 4 then v_name := 'Pancerz'; v_type := 'armor'; v_stat := 'Armor';
    when 5 then v_name := 'Kevlar'; v_type := 'armor'; v_stat := 'Dodge';
    when 6 then v_name := 'Hełm Taktyczny'; v_type := 'armor'; v_stat := 'HP';
    when 7 then v_name := 'Buty Wojskowe'; v_type := 'armor'; v_stat := 'Armor';
    when 8 then v_name := 'Sygnet'; v_type := 'accessory'; v_stat := 'Crit';
    when 9 then v_name := 'Łańcuch'; v_type := 'accessory'; v_stat := 'Damage';
    when 10 then v_name := 'Pas Bojowy'; v_type := 'accessory'; v_stat := 'HP';
    else v_name := 'Amulet Skupienia'; v_type := 'accessory'; v_stat := 'Energy';
  end case;

  v_prefix := case v_rarity
    when 'Legendary' then 'Mityczny'
    when 'Epic' then 'Epicki'
    when 'Rare' then 'Wzmocniony'
    else 'Treningowy'
  end;

  v_value := case
    when v_stat in ('Crit', 'Dodge') then
      case v_rarity when 'Legendary' then 8 when 'Epic' then 6 when 'Rare' then 4 else 2 end
    else
      case v_rarity when 'Legendary' then 45 when 'Epic' then 28 when 'Rare' then 16 else 8 end
  end;

  v_item := jsonb_build_object(
    'id', v_item_id,
    'name', v_prefix || ' ' || v_name,
    'type', v_type,
    'rarity', v_rarity,
    'statBoost', jsonb_build_object('stat', v_stat, 'value', v_value)
  );

  insert into public.inventory (
    id, user_id, name, type, rarity, stat_boost_stat, stat_boost_value
  ) values (
    v_item_id, p_user, v_prefix || ' ' || v_name, v_type, v_rarity, v_stat, v_value
  );

  return v_item;
end;
$$;

-- ——— Server-generated bots and weekly boss ———

create or replace function public.arena_bot_snapshot(p_key text, p_power integer)
returns jsonb
language plpgsql
immutable
as $$
declare
  v_key text := lower(coalesce(p_key, ''));
  v_power integer;
  v_avg integer;
  v_name_pl text;
  v_name_en text;
  v_difficulty text;
  v_multiplier numeric;
  v_factor numeric;
  v_hp integer;
  v_damage integer;
  v_armor integer;
  v_dodge numeric;
  v_crit numeric;
  v_energy integer;
  v_rating integer;
begin
  case v_key
    when 'iron' then
      v_name_pl := 'Żelazny Strażnik'; v_name_en := 'Iron Sentinel';
      v_difficulty := 'weaker'; v_multiplier := 0.55; v_factor := 0.78;
    when 'storm' then
      v_name_pl := 'Burzowy Wojownik'; v_name_en := 'Storm Warrior';
      v_difficulty := 'balanced'; v_multiplier := 1.0; v_factor := 0.95;
    when 'viper' then
      v_name_pl := 'Żmija z Piasku'; v_name_en := 'Sand Viper';
      v_difficulty := 'balanced'; v_multiplier := 1.0; v_factor := 1.0;
    when 'titan' then
      v_name_pl := 'Tytan Koloseum'; v_name_en := 'Colosseum Titan';
      v_difficulty := 'stronger'; v_multiplier := 1.5; v_factor := 1.18;
    when 'ghost' then
      v_name_pl := 'Widmowy Gladiator'; v_name_en := 'Phantom Gladiator';
      v_difficulty := 'stronger'; v_multiplier := 1.4; v_factor := 1.12;
    when 'ember' then
      v_name_pl := 'Płonący Rywal'; v_name_en := 'Blazing Rival';
      v_difficulty := 'weaker'; v_multiplier := 0.8; v_factor := 0.9;
    else
      raise exception 'invalid_bot' using errcode = 'P0001';
  end case;

  v_power := greatest(6, round(greatest(coalesce(p_power, 6), 6) * v_factor)::integer);
  v_avg := greatest(1, round(v_power / 6.0)::integer);

  v_hp := 100 + (v_avg * 10) + case v_key when 'titan' then 45 when 'iron' then 30 else 0 end;
  v_damage := 10 + (v_avg * 2) + case v_key when 'ember' then 6 when 'viper' then 3 else 0 end;
  v_armor := v_avg + case v_key when 'iron' then 8 when 'titan' then 5 else 0 end;
  v_dodge := least(60, (v_avg * 0.5) + case v_key when 'ghost' then 8 when 'viper' then 5 else 0 end);
  v_crit := least(60, (v_avg * 0.5) + case v_key when 'ember' then 7 when 'storm' then 4 else 0 end);
  v_energy := 50 + (v_avg * 5) + case v_key when 'storm' then 15 else 0 end;
  v_rating := greatest(600, 1000 + ((v_power - greatest(coalesce(p_power, 6), 6)) * 12));

  return jsonb_build_object(
    'userId', null,
    'name', v_name_pl,
    'namePl', v_name_pl,
    'nameEn', v_name_en,
    'titleKey', null,
    'titlePl', null,
    'titleEn', null,
    'division', public.arena_division_for_rating(v_rating),
    'rating', v_rating,
    'power', v_power,
    'mainStat', case v_key when 'iron' then 'Chest' when 'storm' then 'Shoulders' when 'viper' then 'Legs' when 'titan' then 'Arms' when 'ghost' then 'Back' else 'Core' end,
    'hp', v_hp,
    'maxHp', v_hp,
    'energy', v_energy,
    'maxEnergy', v_energy,
    'damage', v_damage,
    'armor', v_armor,
    'dodge', v_dodge,
    'crit', v_crit,
    'kind', 'bot',
    'botKey', v_key,
    'difficulty', v_difficulty,
    'rewardMultiplier', v_multiplier,
    'recent', '[]'::jsonb
  );
end;
$$;

create or replace function public.arena_boss_snapshot(p_power integer)
returns jsonb
language plpgsql
stable
as $$
declare
  v_power integer := greatest(12, round(greatest(coalesce(p_power, 12), 12) * 1.35)::integer);
  v_avg integer := greatest(2, round(greatest(coalesce(p_power, 12), 12) * 1.35 / 6.0)::integer);
  v_hp integer;
  v_damage integer;
  v_armor integer;
  v_energy integer;
  v_rating integer;
begin
  v_hp := 100 + (v_avg * 10) + 80;
  v_damage := 10 + (v_avg * 2) + 8;
  v_armor := v_avg + 10;
  v_energy := 50 + (v_avg * 5) + 20;
  v_rating := 1400 + v_power;

  return jsonb_build_object(
    'userId', null,
    'name', 'Strażnik Tygodnia',
    'namePl', 'Strażnik Tygodnia',
    'nameEn', 'Weekly Warden',
    'titleKey', null,
    'titlePl', null,
    'titleEn', null,
    'division', public.arena_division_for_rating(v_rating),
    'rating', v_rating,
    'power', v_power,
    'mainStat', 'Chest',
    'hp', v_hp,
    'maxHp', v_hp,
    'energy', v_energy,
    'maxEnergy', v_energy,
    'damage', v_damage,
    'armor', v_armor,
    'dodge', least(60, v_avg * 0.5),
    'crit', least(60, v_avg * 0.5 + 5),
    'kind', 'boss',
    'botKey', 'boss:' || public.arena_week_start()::text,
    'difficulty', 'stronger',
    'rewardMultiplier', 2.5,
    'recent', '[]'::jsonb
  );
end;
$$;

revoke execute on function public.arena_build_snapshot(uuid) from public, anon, authenticated;
revoke execute on function public.arena_ensure_profile(uuid) from public, anon, authenticated;
revoke execute on function public.arena_publish_snapshot() from public, anon;
revoke execute on function public.arena_sync_profile() from public, anon;
revoke execute on function public.arena_grant_item(uuid, text) from public, anon, authenticated;
revoke execute on function public.arena_bot_snapshot(text, integer) from public, anon;
revoke execute on function public.arena_boss_snapshot(integer) from public, anon;

grant execute on function public.arena_publish_snapshot() to authenticated;
grant execute on function public.arena_sync_profile() to authenticated;
grant execute on function public.arena_bot_snapshot(text, integer) to authenticated;
grant execute on function public.arena_boss_snapshot(integer) to authenticated;
grant execute on function public.arena_modifier_by_key(text) to authenticated;
grant execute on function public.arena_daily_modifier() to authenticated;
