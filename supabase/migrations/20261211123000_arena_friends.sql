-- FitQuest - arena battles against friends
-- Returns arena snapshots only for profiles on the current user's friend list.

create or replace function public.arena_friend_opponents()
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

  select coalesce(jsonb_agg(public.arena_build_snapshot(p.id) order by p.username), '[]'::jsonb)
  into v_result
  from public.profiles p
  where p.username = any(v_friends);

  return coalesce(v_result, '[]'::jsonb);
end;
$$;

revoke execute on function public.arena_friend_opponents() from public, anon;
grant execute on function public.arena_friend_opponents() to authenticated;
