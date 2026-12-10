-- FitQuest - security hardening for reward catalogs and Arena helpers.
-- The reward catalogs are read only by SECURITY DEFINER RPCs, so direct
-- client access is revoked and RLS is enabled without a permissive policy.

alter table public.daily_reward_catalog enable row level security;
alter table public.season_reward_catalog enable row level security;

revoke all on table public.daily_reward_catalog from public, anon, authenticated;
revoke all on table public.season_reward_catalog from public, anon, authenticated;

-- Pin search_path on helper functions flagged by the Security Advisor.
alter function public.arena_attack_roll(jsonb, jsonb, text, integer, boolean, integer, text, bigint, integer, text) set search_path = public;
alter function public.arena_boss_snapshot(integer) set search_path = public;
alter function public.arena_bot_snapshot(text, integer) set search_path = public;
alter function public.arena_daily_modifier() set search_path = public;
alter function public.arena_division_for_rating(integer) set search_path = public;
alter function public.arena_division_order(text) set search_path = public;
alter function public.arena_modifier_by_key(text) set search_path = public;
alter function public.arena_next_division(text) set search_path = public;
alter function public.arena_previous_division(text) set search_path = public;
alter function public.arena_roll(bigint, integer, text) set search_path = public;
alter function public.arena_season_id() set search_path = public;
alter function public.arena_today() set search_path = public;
alter function public.arena_week_start() set search_path = public;
alter function public.duel_week_start() set search_path = public;
alter function public.guard_profile_economy() set search_path = public;
