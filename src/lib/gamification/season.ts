import type { WorkoutLog } from '../workoutStorage';
import type { GamificationSeasonState, ItemRarity } from './types';

export const SEASON_XP_PER_LEVEL = 200;
export const SEASON_MAX_LEVEL = 30;

export interface SeasonReward {
  level: number;
  coins: number;
  xp: number;
  chest?: ItemRarity;
  isMilestone: boolean;
}

export interface SeasonState {
  seasonId: string;
  xp: number;
  level: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  claimed: number[];
  claimable: number[];
  rewards: SeasonReward[];
}

const completed = (workout: WorkoutLog): boolean => workout.exercises.some(exercise =>
  exercise.sets.some(set => set.completed)
);

const workoutExp = (workout: WorkoutLog): number => {
  if (workout.expGained > 0) return workout.expGained;
  const sets = workout.exercises.reduce(
    (sum, exercise) => sum + exercise.sets.filter(set => set.completed).length,
    0
  );
  return workout.exercises.length * 20 + sets * 10 + Math.floor((workout.totalVolume || 0) / 1000);
};

export const getSeasonXp = (logs: WorkoutLog[], seasonIdValue: string): number =>
  logs.reduce((sum, workout) => {
    if (!completed(workout)) return sum;
    if (!workout.completedAt.startsWith(seasonIdValue)) return sum;
    return sum + workoutExp(workout);
  }, 0);

export const getSeasonLevel = (xp: number): number =>
  Math.min(SEASON_MAX_LEVEL, Math.max(0, Math.floor(xp / SEASON_XP_PER_LEVEL)));

export const getSeasonReward = (level: number): SeasonReward => {
  const isMilestone = level % 5 === 0;
  if (level >= SEASON_MAX_LEVEL) {
    return {
      level,
      coins: 500,
      xp: 0,
      chest: 'Epic',
      isMilestone: true,
    };
  }
  return {
    level,
    coins: isMilestone ? 100 : 25 + level * 2,
    xp: 0,
    chest: isMilestone ? 'Rare' : undefined,
    isMilestone,
  };
};

export const getSeasonRewards = (): SeasonReward[] =>
  Array.from({ length: SEASON_MAX_LEVEL }, (_, index) => getSeasonReward(index + 1));

export const getSeasonState = (
  logs: WorkoutLog[],
  season: GamificationSeasonState
): SeasonState => {
  const xp = getSeasonXp(logs, season.seasonId);
  const level = getSeasonLevel(xp);
  const xpIntoLevel = xp - level * SEASON_XP_PER_LEVEL;
  const xpForNextLevel = level >= SEASON_MAX_LEVEL ? 0 : SEASON_XP_PER_LEVEL;
  const rewards = getSeasonRewards();
  const claimable = rewards
    .filter(reward => reward.level <= level && !season.claimed.includes(reward.level))
    .map(reward => reward.level);

  return {
    seasonId: season.seasonId,
    xp,
    level,
    xpIntoLevel,
    xpForNextLevel,
    claimed: season.claimed,
    claimable,
    rewards,
  };
};

export const seasonLabel = (seasonIdValue: string, locale: 'pl' | 'en'): string => {
  const [year, month] = seasonIdValue.split('-').map(Number);
  const date = new Date(year, (month || 1) - 1, 1);
  const label = date.toLocaleDateString(locale === 'en' ? 'en-GB' : 'pl-PL', {
    month: 'long',
    year: 'numeric',
  });
  return label.charAt(0).toUpperCase() + label.slice(1);
};

export const seasonTitle = (level: number, locale: 'pl' | 'en'): string => (
  locale === 'en'
    ? `Season level ${level}`
    : `Poziom sezonu ${level}`
);
