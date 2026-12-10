import { supabase } from './supabaseClient';

export interface GuildMember {
  userId: string;
  username: string;
  role: 'owner' | 'officer' | 'member';
  level: number;
  streak: number;
  weeklyWorkouts: number;
  arenaRating: number;
  division: 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond' | 'master';
  titlePl: string | null;
  titleEn: string | null;
  heroIcon: string | null;
  heroColor: string | null;
}

export interface GuildLeaderboardEntry {
  guildId: string;
  name: string;
  tag: string;
  members: number;
  weeklyWorkouts: number;
}

export interface Guild {
  id: string;
  name: string;
  tag: string;
  owner_id: string;
  invite_code: string;
  created_at: string;
  weeklyWorkouts: number;
  weeklyGoal: number;
  members: GuildMember[];
  leaderboard: GuildLeaderboardEntry[];
}

export interface GuildState {
  guild: Guild | null;
}

const rpc = async <T>(name: string, params?: Record<string, unknown>): Promise<T> => {
  const { data, error } = await supabase.rpc(name, params);
  if (error) throw new Error(error.message || error.code || 'guild_error');
  return data as T;
};

export const fetchGuildState = () => rpc<GuildState>('guild_state');

export const createGuild = (name: string, tag: string) =>
  rpc<GuildState>('create_guild', { p_name: name, p_tag: tag });

export const joinGuild = (code: string) =>
  rpc<GuildState>('join_guild', { p_code: code });

export const leaveGuild = () => rpc<GuildState>('leave_guild');
