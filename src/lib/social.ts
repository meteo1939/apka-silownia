import { supabase } from './supabaseClient';

export type SocialDivision = 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond' | 'master';

export interface LeaderboardPlayer {
  userId: string;
  username: string;
  level: number;
  prestige: number;
  streak: number;
  muscleTotal: number;
  arenaRating: number;
  division: SocialDivision;
  titlePl: string | null;
  titleEn: string | null;
  heroIcon: string | null;
  heroColor: string | null;
  isMe: boolean;
}

export interface FriendWorkout {
  name: string;
  completedAt: string;
  exp: number;
  muscles: string[];
}

export interface FriendActivityEntry {
  userId: string;
  username: string;
  level: number;
  streak: number;
  arenaRating: number;
  division: SocialDivision;
  titlePl: string | null;
  titleEn: string | null;
  heroIcon: string | null;
  heroColor: string | null;
  lastWorkouts: FriendWorkout[];
}

const rpc = async <T>(name: string, params?: Record<string, unknown>): Promise<T> => {
  const { data, error } = await supabase.rpc(name, params);
  if (error) throw new Error(error.message || error.code || 'social_error');
  return data as T;
};

export const fetchLeaderboard = () => rpc<LeaderboardPlayer[]>('leaderboard_entries');

export const fetchFriendActivity = () => rpc<FriendActivityEntry[]>('friend_activity');

export const searchPlayers = (query: string) =>
  rpc<LeaderboardPlayer[]>('search_players', { p_query: query });
