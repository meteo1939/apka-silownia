import { supabase } from './supabaseClient';

export interface DailyRewardResult {
  alreadyClaimed: boolean;
  day: number;
  coins: number;
  xp: number;
  shield: number;
}

export interface SeasonRewardResult {
  alreadyClaimed: boolean;
  level: number;
  coins: number;
  xp: number;
  chest: 'Rare' | 'Epic' | null;
}

const mapDaily = (data: unknown): DailyRewardResult | null => {
  if (!data || typeof data !== 'object') return null;
  const row = data as Record<string, unknown>;
  return {
    alreadyClaimed: row.already_claimed === true,
    day: Number(row.day) || 0,
    coins: Number(row.coins) || 0,
    xp: Number(row.xp) || 0,
    shield: Number(row.shield) || 0,
  };
};

const mapSeason = (data: unknown): SeasonRewardResult | null => {
  if (!data || typeof data !== 'object') return null;
  const row = data as Record<string, unknown>;
  const chest = row.chest === 'Rare' || row.chest === 'Epic' ? row.chest : null;
  return {
    alreadyClaimed: row.already_claimed === true,
    level: Number(row.level) || 0,
    coins: Number(row.coins) || 0,
    xp: Number(row.xp) || 0,
    chest,
  };
};

export const claimDailyReward = async (): Promise<DailyRewardResult | null> => {
  const { data, error } = await supabase.rpc('claim_daily_reward');
  if (error) throw error;
  return mapDaily(data);
};

export const claimSeasonReward = async (level: number): Promise<SeasonRewardResult | null> => {
  const { data, error } = await supabase.rpc('claim_season_reward', { p_level: level });
  if (error) throw error;
  return mapSeason(data);
};
