-- FitQuest - profiles are private again.
-- Leaderboards, friend search and activity feeds use SECURITY DEFINER RPCs,
-- so authenticated clients no longer need direct access to other profile rows.

drop policy if exists "Anyone can view all profiles" on public.profiles;
drop policy if exists "Users can view own profile" on public.profiles;

create policy "Users can view own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);
