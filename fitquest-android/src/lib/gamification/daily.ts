import type { GamificationDailyState, ItemRarity } from './types';
import { isYesterday, MAX_STREAK_SHIELDS, toDateKey } from './gamification';

export interface DailyReward {
  day: number;
  coins: number;
  xp: number;
  shield: number;
  chest?: ItemRarity;
}

export const DAILY_SHIELD_PRICE = 150;

export const DAILY_REWARDS: DailyReward[] = [
  { day: 1, coins: 20, xp: 20, shield: 0 },
  { day: 2, coins: 30, xp: 30, shield: 0 },
  { day: 3, coins: 40, xp: 40, shield: 0 },
  { day: 4, coins: 50, xp: 50, shield: 0 },
  { day: 5, coins: 60, xp: 60, shield: 0 },
  { day: 6, coins: 80, xp: 80, shield: 0 },
  { day: 7, coins: 120, xp: 120, shield: 1, chest: 'Rare' },
];

export interface DailyState {
  todayKey: string;
  claimedToday: boolean;
  /** Indeks 0-6 nagrody, którą można odebrać teraz. */
  nextDayIndex: number;
  nextReward: DailyReward;
  shields: number;
  maxShields: number;
  cycleDay: number;
}

export const getDailyState = (
  daily: GamificationDailyState,
  now: Date = new Date()
): DailyState => {
  const todayKey = toDateKey(now);
  const claimedToday = daily.lastClaimDate === todayKey;
  const consecutive = daily.lastClaimDate ? isYesterday(daily.lastClaimDate, todayKey) : false;
  const nextDayIndex = claimedToday
    ? daily.cycleDay
    : consecutive
      ? (daily.cycleDay + 1) % DAILY_REWARDS.length
      : 0;

  return {
    todayKey,
    claimedToday,
    nextDayIndex,
    nextReward: DAILY_REWARDS[nextDayIndex],
    shields: daily.shields,
    maxShields: MAX_STREAK_SHIELDS,
    cycleDay: daily.cycleDay,
  };
};

export const getDailyClaim = (
  daily: GamificationDailyState,
  now: Date = new Date()
): DailyReward | null => {
  const state = getDailyState(daily, now);
  return state.claimedToday ? null : state.nextReward;
};

export const nextDailyState = (
  daily: GamificationDailyState,
  now: Date = new Date()
): GamificationDailyState | null => {
  const state = getDailyState(daily, now);
  if (state.claimedToday) return null;
  return {
    lastClaimDate: state.todayKey,
    cycleDay: state.nextDayIndex,
    shields: Math.min(MAX_STREAK_SHIELDS, state.shields + state.nextReward.shield),
  };
};
