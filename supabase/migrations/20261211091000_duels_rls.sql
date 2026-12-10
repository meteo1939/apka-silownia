-- FitQuest - duels are written only through SECURITY DEFINER RPCs.
-- Keep direct reads for participants, but remove client-side insert/update so
-- nobody can overwrite winner_id or target through the Data API.

drop policy if exists "Users can create own duels" on public.duels;
drop policy if exists "Participants can update duels" on public.duels;
