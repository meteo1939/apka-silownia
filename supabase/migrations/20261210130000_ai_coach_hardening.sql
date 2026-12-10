-- FitQuest — utwardzenie warstwy AI
-- Cache i licznik może zapisywać wyłącznie Edge Function kluczem service_role.

drop policy if exists "ai_insights_insert_own" on public.ai_insights;
drop policy if exists "ai_insights_update_own" on public.ai_insights;

revoke all on function public.consume_ai_quota(uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_ai_quota(uuid, integer, integer) to service_role;

comment on function public.consume_ai_quota(uuid, integer, integer) is
  'Atomowo zużywa jedno wywołanie AI dla wskazanego użytkownika. Wywoływana wyłącznie przez Edge Function z kluczem service_role.';
