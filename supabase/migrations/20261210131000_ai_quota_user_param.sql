-- FitQuest — kwota AI liczona dla użytkownika przekazanego przez Edge Function
-- Service role nie ma kontekstu auth.uid(), dlatego user_id jest parametrem.

drop function if exists public.consume_ai_quota(integer, integer);

create or replace function public.consume_ai_quota(
  p_user_id uuid,
  p_user_limit integer default 3,
  p_global_limit integer default 60
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  today date := (now() at time zone 'Europe/Warsaw')::date;
  new_count integer;
  global_count integer;
begin
  if p_user_id is null then
    return false;
  end if;

  if p_user_limit is null or p_user_limit < 1 or p_user_limit > 20 then
    p_user_limit := 3;
  end if;
  if p_global_limit is null or p_global_limit < 1 or p_global_limit > 1000 then
    p_global_limit := 60;
  end if;

  select coalesce(sum(count), 0)
    into global_count
    from public.ai_usage
   where usage_date = today;

  if global_count >= p_global_limit then
    return false;
  end if;

  insert into public.ai_usage (user_id, usage_date, count)
  values (p_user_id, today, 1)
  on conflict (user_id, usage_date) do update
    set count = public.ai_usage.count + 1
    where public.ai_usage.count < p_user_limit
  returning count into new_count;

  return new_count is not null;
end;
$$;

revoke all on function public.consume_ai_quota(uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_ai_quota(uuid, integer, integer) to service_role;

comment on function public.consume_ai_quota(uuid, integer, integer) is
  'Atomowo zużywa jedno wywołanie AI dla wskazanego użytkownika. Wywoływana wyłącznie przez Edge Function z kluczem service_role.';
