-- FitQuest - real 1v1 duels
-- Adds a small backend for weekly challenges between registered users.
-- Progress is derived from completed workouts, so clients cannot fake counts.

create table if not exists public.duels (
  id uuid primary key default gen_random_uuid(),
  challenger_id uuid not null references auth.users(id) on delete cascade,
  opponent_id uuid not null references auth.users(id) on delete cascade,
  target integer not null check (target between 1 and 7),
  week_start date not null,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'declined', 'completed')),
  winner_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  completed_at timestamptz,
  constraint duels_distinct_users check (challenger_id <> opponent_id),
  constraint duels_unique_week unique (challenger_id, opponent_id, week_start)
);

alter table public.duels enable row level security;

drop policy if exists "Participants can view duels" on public.duels;
create policy "Participants can view duels"
  on public.duels for select
  to authenticated
  using ((select auth.uid()) in (challenger_id, opponent_id));

drop policy if exists "Users can create own duels" on public.duels;
create policy "Users can create own duels"
  on public.duels for insert
  to authenticated
  with check ((select auth.uid()) = challenger_id);

drop policy if exists "Participants can update duels" on public.duels;
create policy "Participants can update duels"
  on public.duels for update
  to authenticated
  using ((select auth.uid()) in (challenger_id, opponent_id))
  with check ((select auth.uid()) in (challenger_id, opponent_id));

create index if not exists duels_challenger_idx on public.duels (challenger_id, week_start);
create index if not exists duels_opponent_idx on public.duels (opponent_id, week_start);

create or replace function public.duel_week_start()
returns date
language sql
stable
as $$
  select (date_trunc('week', (now() at time zone 'Europe/Warsaw'))::date);
$$;

create or replace function public.send_duel(p_opponent_username text, p_target integer)
returns public.duels
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_opponent uuid;
  v_week date := public.duel_week_start();
  v_duel public.duels;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;
  if p_target is null or p_target < 1 or p_target > 7 then
    raise exception 'invalid_target' using errcode = 'P0001';
  end if;

  select id into v_opponent
  from public.profiles
  where lower(username) = lower(trim(p_opponent_username))
  limit 1;

  if v_opponent is null then
    raise exception 'opponent_not_found' using errcode = 'P0001';
  end if;
  if v_opponent = v_uid then
    raise exception 'cannot_challenge_self' using errcode = 'P0001';
  end if;

  insert into public.duels (challenger_id, opponent_id, target, week_start)
  values (v_uid, v_opponent, p_target, v_week)
  on conflict (challenger_id, opponent_id, week_start) do update
    set target = excluded.target,
        status = 'pending',
        winner_id = null,
        accepted_at = null,
        completed_at = null
  returning * into v_duel;

  return v_duel;
end;
$$;

create or replace function public.respond_duel(p_duel_id uuid, p_accept boolean)
returns public.duels
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_duel public.duels;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  update public.duels
  set status = case when p_accept then 'accepted' else 'declined' end,
      accepted_at = case when p_accept then now() else null end
  where id = p_duel_id
    and opponent_id = v_uid
    and status = 'pending'
  returning * into v_duel;

  if v_duel.id is null then
    raise exception 'duel_not_found' using errcode = 'P0001';
  end if;
  return v_duel;
end;
$$;

create or replace function public.list_duels()
returns table (
  id uuid,
  challenger_id uuid,
  opponent_id uuid,
  challenger_username text,
  opponent_username text,
  target integer,
  week_start date,
  status text,
  winner_id uuid,
  challenger_workouts integer,
  opponent_workouts integer,
  created_at timestamptz
)
language sql
security definer
set search_path = public
as $$
  select
    d.id,
    d.challenger_id,
    d.opponent_id,
    cp.username,
    op.username,
    d.target,
    d.week_start,
    d.status,
    d.winner_id,
    coalesce((
      select count(*)::integer from public.workouts w
      where w.user_id = d.challenger_id
        and w.completed_at >= d.week_start::timestamptz
        and w.completed_at < (d.week_start + 7)::timestamptz
    ), 0),
    coalesce((
      select count(*)::integer from public.workouts w
      where w.user_id = d.opponent_id
        and w.completed_at >= d.week_start::timestamptz
        and w.completed_at < (d.week_start + 7)::timestamptz
    ), 0),
    d.created_at
  from public.duels d
  join public.profiles cp on cp.id = d.challenger_id
  join public.profiles op on op.id = d.opponent_id
  where auth.uid() in (d.challenger_id, d.opponent_id)
  order by d.created_at desc
  limit 30;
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

  return v_duel;
end;
$$;

revoke execute on function public.duel_week_start() from public, anon, authenticated;
revoke execute on function public.send_duel(text, integer) from public, anon;
revoke execute on function public.respond_duel(uuid, boolean) from public, anon;
revoke execute on function public.list_duels() from public, anon;
revoke execute on function public.claim_duel(uuid) from public, anon;

grant execute on function public.send_duel(text, integer) to authenticated;
grant execute on function public.respond_duel(uuid, boolean) to authenticated;
grant execute on function public.list_duels() to authenticated;
grant execute on function public.claim_duel(uuid) to authenticated;
