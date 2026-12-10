-- FitQuest - server-side economy guard
-- Direct client updates of coins/prestige are blocked by a trigger.
-- Spending is validated by an RPC. Reward additions are capped per day.

create table if not exists public.economy_daily_grants (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  coins integer not null default 0,
  prestige integer not null default 0,
  primary key (user_id, day)
);

alter table public.economy_daily_grants enable row level security;

drop policy if exists "Users can view own economy grants" on public.economy_daily_grants;
create policy "Users can view own economy grants"
  on public.economy_daily_grants for select
  to authenticated
  using ((select auth.uid()) = user_id);

create or replace function public.economy_balance()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_coins integer;
  v_prestige integer;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;
  select coins, prestige into v_coins, v_prestige from public.profiles where id = v_uid;
  return jsonb_build_object('coins', coalesce(v_coins, 0), 'prestige', coalesce(v_prestige, 0));
end;
$$;

create or replace function public.economy_add_coins(p_amount integer)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_today date := (now() at time zone 'Europe/Warsaw')::date;
  v_amount integer := greatest(0, least(coalesce(p_amount, 0), 200));
  v_granted integer := 0;
  v_allowed integer;
  v_coins integer;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  insert into public.economy_daily_grants (user_id, day)
  values (v_uid, v_today)
  on conflict (user_id, day) do nothing;

  select coins into v_granted
  from public.economy_daily_grants
  where user_id = v_uid and day = v_today
  for update;

  v_allowed := greatest(0, least(v_amount, 500 - coalesce(v_granted, 0)));

  if v_allowed = 0 then
    select coins into v_coins from public.profiles where id = v_uid;
    return jsonb_build_object('ok', false, 'added', 0, 'coins', coalesce(v_coins, 0));
  end if;

  update public.profiles
  set coins = coins + v_allowed,
      updated_at = now()
  where id = v_uid
  returning coins into v_coins;

  update public.economy_daily_grants
  set coins = coins + v_allowed
  where user_id = v_uid and day = v_today;

  return jsonb_build_object('ok', true, 'added', v_allowed, 'coins', coalesce(v_coins, 0));
end;
$$;

create or replace function public.economy_add_prestige(p_amount integer)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_today date := (now() at time zone 'Europe/Warsaw')::date;
  v_amount integer := greatest(0, least(coalesce(p_amount, 0), 300));
  v_granted integer := 0;
  v_allowed integer;
  v_prestige integer;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  insert into public.economy_daily_grants (user_id, day)
  values (v_uid, v_today)
  on conflict (user_id, day) do nothing;

  select prestige into v_granted
  from public.economy_daily_grants
  where user_id = v_uid and day = v_today
  for update;

  v_allowed := greatest(0, least(v_amount, 500 - coalesce(v_granted, 0)));

  if v_allowed = 0 then
    select prestige into v_prestige from public.profiles where id = v_uid;
    return jsonb_build_object('ok', false, 'added', 0, 'prestige', coalesce(v_prestige, 0));
  end if;

  update public.profiles
  set prestige = prestige + v_allowed,
      updated_at = now()
  where id = v_uid
  returning prestige into v_prestige;

  update public.economy_daily_grants
  set prestige = prestige + v_allowed
  where user_id = v_uid and day = v_today;

  return jsonb_build_object('ok', true, 'added', v_allowed, 'prestige', coalesce(v_prestige, 0));
end;
$$;

create or replace function public.economy_spend_coins(p_amount integer)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_amount integer := greatest(1, least(coalesce(p_amount, 0), 1000000));
  v_coins integer;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  update public.profiles
  set coins = coins - v_amount,
      updated_at = now()
  where id = v_uid and coins >= v_amount
  returning coins into v_coins;

  if v_coins is null then
    select coins into v_coins from public.profiles where id = v_uid;
    return jsonb_build_object('ok', false, 'coins', coalesce(v_coins, 0));
  end if;

  return jsonb_build_object('ok', true, 'coins', v_coins);
end;
$$;

create or replace function public.guard_profile_economy()
returns trigger
language plpgsql
as $$
begin
  if current_user in ('authenticated', 'anon')
     and (new.coins is distinct from old.coins or new.prestige is distinct from old.prestige) then
    raise exception 'economy_rpc_required' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_guard_economy on public.profiles;
create trigger profiles_guard_economy
  before update on public.profiles
  for each row
  execute function public.guard_profile_economy();

revoke execute on function public.economy_balance() from public, anon;
revoke execute on function public.economy_add_coins(integer) from public, anon;
revoke execute on function public.economy_add_prestige(integer) from public, anon;
revoke execute on function public.economy_spend_coins(integer) from public, anon;

grant execute on function public.economy_balance() to authenticated;
grant execute on function public.economy_add_coins(integer) to authenticated;
grant execute on function public.economy_add_prestige(integer) to authenticated;
grant execute on function public.economy_spend_coins(integer) to authenticated;
