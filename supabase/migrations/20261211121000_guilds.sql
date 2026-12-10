-- FitQuest - guilds / clans
-- Lightweight social groups with weekly workout goals and a guild ranking.

create table if not exists public.guilds (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 3 and 24),
  tag text not null check (tag ~ '^[A-Z0-9]{2,5}$'),
  owner_id uuid not null references auth.users(id) on delete cascade,
  invite_code text not null unique,
  created_at timestamptz not null default now()
);

create unique index if not exists guilds_name_lower_idx on public.guilds (lower(name));
create unique index if not exists guilds_tag_lower_idx on public.guilds (lower(tag));

create table if not exists public.guild_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  guild_id uuid not null references public.guilds(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'officer', 'member')),
  joined_at timestamptz not null default now()
);

create index if not exists guild_members_guild_idx on public.guild_members (guild_id, joined_at);

alter table public.guilds enable row level security;
alter table public.guild_members enable row level security;

-- Direct table access is intentionally denied. Everything goes through RPCs.
drop policy if exists "Members can view guild" on public.guilds;
drop policy if exists "Members can view guild members" on public.guild_members;

create or replace function public.guild_state()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_guild_id uuid;
  v_guild jsonb;
  v_members jsonb := '[]'::jsonb;
  v_weekly integer := 0;
  v_leaderboard jsonb := '[]'::jsonb;
  v_week date := (date_trunc('week', (now() at time zone 'Europe/Warsaw')))::date;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  select guild_id into v_guild_id
  from public.guild_members
  where user_id = v_uid;

  if v_guild_id is null then
    return jsonb_build_object('guild', null);
  end if;

  select to_jsonb(g) into v_guild
  from public.guilds g
  where g.id = v_guild_id;

  select coalesce(jsonb_agg(jsonb_build_object(
    'userId', gm.user_id,
    'username', p.username,
    'role', gm.role,
    'level', p.level,
    'streak', p.streak,
    'weeklyWorkouts', coalesce((
      select count(*)::integer from public.workouts w
      where w.user_id = gm.user_id
        and w.completed_at >= v_week::timestamptz
    ), 0),
    'arenaRating', coalesce(ap.rating, 1000),
    'division', coalesce(ap.division, 'bronze'),
    'titlePl', si.title_pl,
    'titleEn', si.title_en,
    'heroIcon', p.hero_icon,
    'heroColor', p.hero_color
  ) order by
    case gm.role when 'owner' then 0 when 'officer' then 1 else 2 end,
    p.username), '[]'::jsonb)
  into v_members
  from public.guild_members gm
  join public.profiles p on p.id = gm.user_id
  left join public.arena_profiles ap on ap.user_id = gm.user_id
  left join public.arena_shop_items si on si.key = ap.title_key
  where gm.guild_id = v_guild_id;

  select coalesce(sum((
    select count(*)::integer from public.workouts w
    where w.user_id = gm.user_id
      and w.completed_at >= v_week::timestamptz
  )), 0)
  into v_weekly
  from public.guild_members gm
  where gm.guild_id = v_guild_id;

  select coalesce(jsonb_agg(jsonb_build_object(
    'guildId', s.guild_id,
    'name', s.name,
    'tag', s.tag,
    'members', s.members,
    'weeklyWorkouts', s.weekly_workouts
  ) order by s.weekly_workouts desc, s.name), '[]'::jsonb)
  into v_leaderboard
  from (
    select
      g.id as guild_id,
      g.name,
      g.tag,
      count(distinct gm.user_id)::integer as members,
      coalesce(sum((
        select count(*)::integer from public.workouts w
        where w.user_id = gm.user_id
          and w.completed_at >= v_week::timestamptz
      )), 0)::integer as weekly_workouts
    from public.guilds g
    left join public.guild_members gm on gm.guild_id = g.id
    group by g.id, g.name, g.tag
    order by weekly_workouts desc, g.name
    limit 10
  ) s;

  return jsonb_build_object(
    'guild', coalesce(v_guild, '{}'::jsonb) || jsonb_build_object(
      'weeklyWorkouts', v_weekly,
      'weeklyGoal', 20,
      'members', v_members,
      'leaderboard', v_leaderboard
    )
  );
end;
$$;

create or replace function public.create_guild(p_name text, p_tag text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_name text := trim(coalesce(p_name, ''));
  v_tag text := upper(trim(coalesce(p_tag, '')));
  v_code text;
  v_guild_id uuid;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;
  if char_length(v_name) < 3 or char_length(v_name) > 24 then
    raise exception 'invalid_guild_name' using errcode = 'P0001';
  end if;
  if v_tag !~ '^[A-Z0-9]{2,5}$' then
    raise exception 'invalid_guild_tag' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.guild_members where user_id = v_uid) then
    raise exception 'already_in_guild' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.guilds where lower(name) = lower(v_name)) then
    raise exception 'guild_name_taken' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.guilds where lower(tag) = lower(v_tag)) then
    raise exception 'guild_tag_taken' using errcode = 'P0001';
  end if;

  loop
    v_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    exit when not exists (select 1 from public.guilds where invite_code = v_code);
  end loop;

  insert into public.guilds (name, tag, owner_id, invite_code)
  values (v_name, v_tag, v_uid, v_code)
  returning id into v_guild_id;

  insert into public.guild_members (user_id, guild_id, role)
  values (v_uid, v_guild_id, 'owner');

  return public.guild_state();
end;
$$;

create or replace function public.join_guild(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_code text := upper(trim(coalesce(p_code, '')));
  v_guild_id uuid;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;
  if v_code = '' then
    raise exception 'invalid_invite_code' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.guild_members where user_id = v_uid) then
    raise exception 'already_in_guild' using errcode = 'P0001';
  end if;

  select id into v_guild_id from public.guilds where invite_code = v_code;
  if v_guild_id is null then
    raise exception 'guild_not_found' using errcode = 'P0001';
  end if;

  insert into public.guild_members (user_id, guild_id, role)
  values (v_uid, v_guild_id, 'member');

  return public.guild_state();
end;
$$;

create or replace function public.leave_guild()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_guild_id uuid;
  v_role text;
  v_next uuid;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  select guild_id, role into v_guild_id, v_role
  from public.guild_members
  where user_id = v_uid;

  if v_guild_id is null then
    return public.guild_state();
  end if;

  if v_role = 'owner' then
    select user_id into v_next
    from public.guild_members
    where guild_id = v_guild_id and user_id <> v_uid
    order by joined_at, user_id
    limit 1;

    if v_next is null then
      delete from public.guilds where id = v_guild_id;
      return jsonb_build_object('guild', null);
    end if;

    update public.guilds set owner_id = v_next where id = v_guild_id;
    update public.guild_members set role = 'owner' where user_id = v_next and guild_id = v_guild_id;
  end if;

  delete from public.guild_members where user_id = v_uid;
  return public.guild_state();
end;
$$;

revoke execute on function public.guild_state() from public, anon;
revoke execute on function public.create_guild(text, text) from public, anon;
revoke execute on function public.join_guild(text) from public, anon;
revoke execute on function public.leave_guild() from public, anon;

grant execute on function public.guild_state() to authenticated;
grant execute on function public.create_guild(text, text) to authenticated;
grant execute on function public.join_guild(text) to authenticated;
grant execute on function public.leave_guild() to authenticated;
