import { supabase } from './supabaseClient';

export type DuelStatus = 'pending' | 'accepted' | 'declined' | 'completed';

export interface Duel {
  id: string;
  challenger_id: string;
  opponent_id: string;
  challenger_username: string;
  opponent_username: string;
  target: number;
  week_start: string;
  status: DuelStatus;
  winner_id: string | null;
  challenger_workouts: number;
  opponent_workouts: number;
  created_at: string;
}

const mapDuel = (row: Record<string, unknown>): Duel => ({
  id: String(row.id),
  challenger_id: String(row.challenger_id),
  opponent_id: String(row.opponent_id),
  challenger_username: String(row.challenger_username ?? ''),
  opponent_username: String(row.opponent_username ?? ''),
  target: Number(row.target) || 3,
  week_start: String(row.week_start ?? ''),
  status: (['pending', 'accepted', 'declined', 'completed'].includes(String(row.status))
    ? row.status
    : 'pending') as DuelStatus,
  winner_id: row.winner_id ? String(row.winner_id) : null,
  challenger_workouts: Number(row.challenger_workouts) || 0,
  opponent_workouts: Number(row.opponent_workouts) || 0,
  created_at: String(row.created_at ?? ''),
});

const rpcError = (error: { message?: string } | null): string | null => {
  if (!error) return null;
  const message = error.message || '';
  if (message.includes('opponent_not_found')) return 'opponent_not_found';
  if (message.includes('cannot_challenge_self')) return 'cannot_challenge_self';
  if (message.includes('target_not_reached')) return 'target_not_reached';
  if (message.includes('duel_not_found')) return 'duel_not_found';
  return 'unknown';
};

export const fetchDuels = async (): Promise<Duel[]> => {
  const { data, error } = await supabase.rpc('list_duels');
  if (error) throw error;
  return Array.isArray(data) ? data.map(row => mapDuel(row as Record<string, unknown>)) : [];
};

export const sendDuel = async (
  opponentUsername: string,
  target: number
): Promise<{ duel: Duel | null; error: string | null }> => {
  const { data, error } = await supabase.rpc('send_duel', {
    p_opponent_username: opponentUsername,
    p_target: target,
  });
  if (error) return { duel: null, error: rpcError(error) };
  return { duel: data ? mapDuel(data as Record<string, unknown>) : null, error: null };
};

export const respondDuel = async (
  duelId: string,
  accept: boolean
): Promise<{ duel: Duel | null; error: string | null }> => {
  const { data, error } = await supabase.rpc('respond_duel', {
    p_duel_id: duelId,
    p_accept: accept,
  });
  if (error) return { duel: null, error: rpcError(error) };
  return { duel: data ? mapDuel(data as Record<string, unknown>) : null, error: null };
};

export const claimDuel = async (
  duelId: string
): Promise<{ duel: Duel | null; error: string | null }> => {
  const { data, error } = await supabase.rpc('claim_duel', { p_duel_id: duelId });
  if (error) return { duel: null, error: rpcError(error) };
  return { duel: data ? mapDuel(data as Record<string, unknown>) : null, error: null };
};
