-- FitQuest - real leaderboard, friend activity and avatar colour
-- Replaces demo rankings with database-backed profiles.

alter table public.profiles
  add column if not exists hero_color text not null default 'magma';

create or replace function public.leaderboard_entries()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_result jsonb;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'userId', p.id,
    'username', p.username,
    'level', p.level,
    'prestige', p.prestige,
    'streak', p.streak,
    'muscleTotal', coalesce(ms.muscle_total, 0),
    'arenaRating', coalesce(ap.rating, 1000),
    'division', coalesce(ap.division, 'bronze'),
    'titlePl', si.title_pl,
    'titleEn', si.title_en,
    'heroIcon', p.hero_icon,
    'heroColor', p.hero_color,
    'isMe', p.id = v_uid
  ) order by p.prestige desc, p.level desc, p.username), '[]'::jsonb)
  into v_result
  from public.profiles p
  left join (
    select user_id, sum(level)::integer as muscle_total
    from public.muscle_stats
    group by user_id
  ) ms on ms.user_id = p.id
  left join public.arena_profiles ap on ap.user_id = p.id
  left join public.arena_shop_items si on si.key = ap.title_key;

  return v_result;
end;
$$;

create or replace function public.friend_activity()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_friends text[];
  v_result jsonb;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  select coalesce(friends, '{}') into v_friends
  from public.profiles
  where id = v_uid;

  if v_friends is null or cardinality(v_friends) = 0 then
    return '[]'::jsonb;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'userId', p.id,
    'username', p.username,
    'level', p.level,
    'streak', p.streak,
    'arenaRating', coalesce(ap.rating, 1000),
    'division', coalesce(ap.division, 'bronze'),
    'titlePl', si.title_pl,
    'titleEn', si.title_en,
    'heroIcon', p.hero_icon,
    'heroColor', p.hero_color,
    'lastWorkouts', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'name', w.name,
        'completedAt', w.completed_at,
        'exp', w.exp_gained,
        'muscles', w.muscles
      ) order by w.completed_at desc), '[]'::jsonb)
      from (
        select name, completed_at, exp_gained, muscles
        from public.workouts
        where user_id = p.id
        order by completed_at desc
        limit 3
      ) w
    )
  ) order by p.username), '[]'::jsonb)
  into v_result
  from public.profiles p
  left join public.arena_profiles ap on ap.user_id = p.id
  left join public.arena_shop_items si on si.key = ap.title_key
  where p.username = any(v_friends);

  return coalesce(v_result, '[]'::jsonb);
end;
$$;

create or replace function public.search_players(p_query text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_query text := trim(coalesce(p_query, ''));
  v_result jsonb;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;
  if length(v_query) < 2 then
    return '[]'::jsonb;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'userId', s.user_id,
    'username', s.username,
    'level', s.level,
    'prestige', s.prestige,
    'streak', s.streak,
    'muscleTotal', 0,
    'arenaRating', s.arena_rating,
    'division', s.division,
    'titlePl', s.title_pl,
    'titleEn', s.title_en,
    'heroIcon', s.hero_icon,
    'heroColor', s.hero_color,
    'isMe', false
  ) order by s.level desc, s.username), '[]'::jsonb)
  into v_result
  from (
    select
      p.id as user_id,
      p.username,
      p.level,
      p.prestige,
      p.streak,
      coalesce(ap.rating, 1000) as arena_rating,
      coalesce(ap.division, 'bronze') as division,
      si.title_pl,
      si.title_en,
      p.hero_icon,
      p.hero_color
    from public.profiles p
    left join public.arena_profiles ap on ap.user_id = p.id
    left join public.arena_shop_items si on si.key = ap.title_key
    where p.id <> v_uid
      and p.username ilike '%' || v_query || '%'
    order by p.level desc, p.username
    limit 10
  ) s;

  return coalesce(v_result, '[]'::jsonb);
end;
$$;

create or replace function public.add_friend_by_username(p_username text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_username text := trim(coalesce(p_username, ''));
  v_friends text[];
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;
  if length(v_username) = 0 then
    raise exception 'invalid_username' using errcode = 'P0001';
  end if;
  if lower(v_username) = lower((select username from public.profiles where id = v_uid)) then
    raise exception 'cannot_add_self' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.profiles where lower(username) = lower(v_username)) then
    raise exception 'player_not_found' using errcode = 'P0001';
  end if;

  update public.profiles
  set friends = (
    select array_agg(distinct entry order by entry)
    from unnest(coalesce(friends, '{}') || array[v_username]) as entry
  ),
  updated_at = now()
  where id = v_uid
  returning friends into v_friends;

  return jsonb_build_object('friends', coalesce(to_jsonb(v_friends), '[]'::jsonb));
end;
$$;

create or replace function public.remove_friend_by_username(p_username text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_username text := trim(coalesce(p_username, ''));
  v_friends text[];
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  update public.profiles
  set friends = array_remove(coalesce(friends, '{}'), v_username),
      updated_at = now()
  where id = v_uid
  returning friends into v_friends;

  return jsonb_build_object('friends', coalesce(to_jsonb(v_friends), '[]'::jsonb));
end;
$$;

revoke execute on function public.leaderboard_entries() from public, anon;
revoke execute on function public.friend_activity() from public, anon;
revoke execute on function public.search_players(text) from public, anon;
revoke execute on function public.add_friend_by_username(text) from public, anon;
revoke execute on function public.remove_friend_by_username(text) from public, anon;

grant execute on function public.leaderboard_entries() to authenticated;
grant execute on function public.friend_activity() to authenticated;
grant execute on function public.search_players(text) to authenticated;
grant execute on function public.add_friend_by_username(text) to authenticated;
grant execute on function public.remove_friend_by_username(text) to authenticated;
