-- FitQuest — self-service account deletion + structured meal macros
-- Safe to run multiple times. Does not delete data when applied.

-- 1. Store macros in columns instead of parsing the meal-name suffix.
alter table public.meals
  add column if not exists protein numeric(7,1) not null default 0,
  add column if not exists carbs numeric(7,1) not null default 0,
  add column if not exists fat numeric(7,1) not null default 0;

comment on column public.meals.protein is 'Protein in grams for this meal.';
comment on column public.meals.carbs is 'Carbohydrates in grams for this meal.';
comment on column public.meals.fat is 'Fat in grams for this meal.';

-- Backfill rows written before the migration. The name suffix was the old
-- storage format: "Meal |P:12g,C:34.5g,F:6g".
update public.meals
set
  protein = coalesce(nullif(substring(name from '\|P:([0-9.]+)g')::numeric, 0), protein),
  carbs = coalesce(nullif(substring(name from '\|C:([0-9.]+)g')::numeric, 0), carbs),
  fat = coalesce(nullif(substring(name from '\|F:([0-9.]+)g')::numeric, 0), fat)
where name ~ '\|P:[0-9.]+g'
  and protein = 0
  and carbs = 0
  and fat = 0;

-- 2. Let an authenticated user delete only their own account.
--    SECURITY DEFINER is required because auth.users is not writable by the
--    anon/authenticated roles. The function takes no arguments, so the caller
--    cannot choose another user id.
create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  current_user_id uuid := auth.uid();
begin
  if current_user_id is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  -- Delete dependent rows explicitly. Some deployments created foreign keys
  -- without ON DELETE CASCADE, and a failed delete must not leave a half-empty
  -- account behind.
  delete from public.equipped_items where user_id = current_user_id;
  delete from public.inventory where user_id = current_user_id;
  delete from public.meals where user_id = current_user_id;
  delete from public.achievements where user_id = current_user_id;
  delete from public.muscle_stats where user_id = current_user_id;
  delete from public.workouts where user_id = current_user_id;
  delete from public.profiles where id = current_user_id;

  delete from auth.users where id = current_user_id;

  if not found then
    raise exception 'Account not found' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;

comment on function public.delete_own_account() is
  'Deletes the calling user and all FitQuest data. Callable only by authenticated users.';
