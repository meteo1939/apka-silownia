-- FitQuest — opcjonalna warstwa AI (asystent treningowy)
-- Zasada: model dostaje wyłącznie zagregowane liczby, bez danych osobowych.
-- Bez klucza dostawcy aplikacja nadal działa na lokalnym silniku reguł.

-- 1. Zgoda i przełącznik AI w profilu użytkownika.
alter table public.profiles
  add column if not exists ai_enabled boolean not null default false,
  add column if not exists ai_consent_at timestamptz;

comment on column public.profiles.ai_enabled is
  'Czy użytkownik włączył opcjonalną analizę AI (domyślnie false).';
comment on column public.profiles.ai_consent_at is
  'Data wyrażenia zgody na wysłanie zagregowanych danych do dostawcy modelu.';

-- 2. Cache odpowiedzi modelu. Klucz obejmuje kontekst i wersję promptu.
create table if not exists public.ai_insights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('weekly_review')),
  period_key text not null,
  context_hash text not null,
  prompt_version text not null,
  model text not null,
  source text not null default 'llm' check (source in ('llm')),
  headline text not null,
  summary text not null,
  actions jsonb not null default '[]'::jsonb check (jsonb_typeof(actions) = 'array'),
  warning text,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  unique (user_id, kind, period_key, context_hash, prompt_version)
);

comment on table public.ai_insights is
  'Cache i historia analiz AI. Przechowuje tylko zagregowane dane i wynik modelu.';

create index if not exists ai_insights_lookup_idx
  on public.ai_insights (user_id, kind, period_key, context_hash, prompt_version, expires_at desc);

-- 3. Licznik zużycia: limit dzienny na użytkownika i globalny.
create table if not exists public.ai_usage (
  user_id uuid not null references public.profiles(id) on delete cascade,
  usage_date date not null,
  count integer not null default 0 check (count >= 0),
  primary key (user_id, usage_date)
);

comment on table public.ai_usage is
  'Dzienne liczniki wywołań AI. Chronią darmowe limity dostawcy przed wyczerpaniem.';

create index if not exists ai_usage_date_idx on public.ai_usage (usage_date);

-- 4. RLS: użytkownik widzi i usuwa tylko własne analizy.
alter table public.ai_insights enable row level security;
alter table public.ai_usage enable row level security;

drop policy if exists "ai_insights_select_own" on public.ai_insights;
create policy "ai_insights_select_own"
  on public.ai_insights for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- Zapis cache wykonuje tylko Edge Function kluczem service_role.
-- Brak polityk INSERT/UPDATE dla authenticated utrudnia podrobienie wyniku.
drop policy if exists "ai_insights_insert_own" on public.ai_insights;
drop policy if exists "ai_insights_update_own" on public.ai_insights;

drop policy if exists "ai_insights_delete_own" on public.ai_insights;
create policy "ai_insights_delete_own"
  on public.ai_insights for delete
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "ai_usage_select_own" on public.ai_usage;
create policy "ai_usage_select_own"
  on public.ai_usage for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- 5. Atomowe zużycie limitu. Wywołuje wyłącznie Edge Function kluczem
--    service_role; użytkownik jest przekazywany jawnie jako p_user_id.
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
