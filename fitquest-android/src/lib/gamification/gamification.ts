import type { GamificationState } from './types';

const DAY_MS = 86_400_000;
export const MAX_STREAK_SHIELDS = 2;

/** Lokalna data w formacie YYYY-MM-DD (bez przesunięcia UTC). */
export const toDateKey = (value: Date): string => {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const parseDateKey = (value: string): Date => {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
};

export const addDays = (value: Date, days: number): Date => {
  const next = new Date(value);
  next.setDate(next.getDate() + days);
  return next;
};

/** Poniedziałek tygodnia zawierającego podaną datę. */
export const startOfWeek = (value: Date): Date => {
  const next = new Date(value);
  next.setHours(0, 0, 0, 0);
  const weekday = (next.getDay() + 6) % 7;
  next.setDate(next.getDate() - weekday);
  return next;
};

export const weekStartKey = (value: Date = new Date()): string => toDateKey(startOfWeek(value));

export const seasonId = (value: Date = new Date()): string =>
  `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}`;

export const startOfSeason = (value: Date = new Date()): Date =>
  new Date(value.getFullYear(), value.getMonth(), 1, 0, 0, 0, 0);

export const startOfNextSeason = (value: Date = new Date()): Date =>
  new Date(value.getFullYear(), value.getMonth() + 1, 1, 0, 0, 0, 0);

export const daysBetween = (fromKey: string, toKey: string): number => {
  const from = parseDateKey(fromKey).getTime();
  const to = parseDateKey(toKey).getTime();
  return Math.round((to - from) / DAY_MS);
};

export const isYesterday = (key: string, todayKey: string): boolean =>
  daysBetween(key, todayKey) === 1;

export const createDefaultGamification = (now: Date = new Date()): GamificationState => ({
  version: 1,
  quests: { weekStart: weekStartKey(now), claimed: [] },
  season: { seasonId: seasonId(now), claimed: [] },
  daily: { lastClaimDate: null, cycleDay: 0, shields: 0 },
  challenge: null,
  title: null,
});

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object';

const clampInt = (value: unknown, min: number, max: number, fallback = 0): number => {
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.round(parsed)));
};

const stringArray = (value: unknown): string[] => (
  Array.isArray(value)
    ? Array.from(new Set(value.filter((entry): entry is string => typeof entry === 'string' && entry.length > 0)))
    : []
);

const numberArray = (value: unknown, min: number, max: number): number[] => (
  Array.isArray(value)
    ? Array.from(new Set(value
        .map(entry => (typeof entry === 'number' ? entry : Number(entry)))
        .filter(entry => Number.isInteger(entry) && entry >= min && entry <= max)))
    : []
);

const dateKeyOrNull = (value: unknown): string | null =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;

/**
 * Sprowadza zapisany stan do aktualnego tygodnia i sezonu. Dzięki temu
 * wyzwania i sezon odnawiają się same, także offline.
 */
export const normalizeGamification = (value: unknown, now: Date = new Date()): GamificationState => {
  const fallback = createDefaultGamification(now);
  if (!isRecord(value)) return fallback;

  const questsRaw = isRecord(value.quests) ? value.quests : {};
  const seasonRaw = isRecord(value.season) ? value.season : {};
  const dailyRaw = isRecord(value.daily) ? value.daily : {};
  const challengeRaw = isRecord(value.challenge) ? value.challenge : null;

  const currentWeek = weekStartKey(now);
  const currentSeason = seasonId(now);

  const questWeek = typeof questsRaw.weekStart === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(questsRaw.weekStart)
    ? questsRaw.weekStart
    : currentWeek;
  const claimWeek = questWeek === currentWeek ? stringArray(questsRaw.claimed) : [];

  const storedSeason = typeof seasonRaw.seasonId === 'string' && /^\d{4}-\d{2}$/.test(seasonRaw.seasonId)
    ? seasonRaw.seasonId
    : currentSeason;
  const seasonClaims = storedSeason === currentSeason ? numberArray(seasonRaw.claimed, 1, 30) : [];

  const challenge = challengeRaw
    && typeof challengeRaw.friend === 'string'
    && challengeRaw.friend.length > 0
    && challengeRaw.weekStart === currentWeek
    ? {
        weekStart: currentWeek,
        friend: challengeRaw.friend.slice(0, 40),
        target: clampInt(challengeRaw.target, 1, 7, 3),
        claimed: challengeRaw.claimed === true,
      }
    : null;

  return {
    version: 1,
    quests: { weekStart: currentWeek, claimed: claimWeek },
    season: { seasonId: currentSeason, claimed: seasonClaims },
    daily: {
      lastClaimDate: dateKeyOrNull(dailyRaw.lastClaimDate),
      cycleDay: clampInt(dailyRaw.cycleDay, 0, 6, 0),
      shields: clampInt(dailyRaw.shields, 0, MAX_STREAK_SHIELDS, 0),
    },
    challenge,
    title: typeof value.title === 'string' && value.title.length <= 60 ? value.title : null,
  };
};

export const withQuestClaim = (state: GamificationState, questId: string): GamificationState => ({
  ...state,
  quests: {
    ...state.quests,
    claimed: state.quests.claimed.includes(questId)
      ? state.quests.claimed
      : [...state.quests.claimed, questId],
  },
});

export const withSeasonClaim = (state: GamificationState, levels: number[]): GamificationState => ({
  ...state,
  season: {
    ...state.season,
    claimed: Array.from(new Set([...state.season.claimed, ...levels])),
  },
});

export const withShieldSpent = (state: GamificationState): GamificationState => ({
  ...state,
  daily: { ...state.daily, shields: Math.max(0, state.daily.shields - 1) },
});

export const withShieldBought = (state: GamificationState): GamificationState => ({
  ...state,
  daily: {
    ...state.daily,
    shields: Math.min(MAX_STREAK_SHIELDS, state.daily.shields + 1),
  },
});
