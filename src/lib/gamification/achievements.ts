import type { WorkoutLog } from '../workoutStorage';
import type { ItemRarity } from './types';
import { weekStartKey } from './gamification';
import { getWeekLogs, isSuggestedPlanWorkout } from './quests';

export type AchievementLocale = 'pl' | 'en';

export interface AchievementTitle {
  pl: string;
  en: string;
}

export interface AchievementDefinition {
  id: string;
  rarity: ItemRarity;
  label: Record<AchievementLocale, string>;
  desc: Record<AchievementLocale, string>;
  title?: AchievementTitle;
  /** Kolejność prezentacji w dzienniku osiągnięć. */
  order: number;
}

export interface AchievementContext {
  workoutCount: number;
  totalSets: number;
  totalVolume: number;
  bestVolume: number;
  prCount: number;
  weekWorkouts: number;
  last30Workouts: number;
  planWorkouts: number;
  earlyWorkouts: number;
  lateWorkouts: number;
  streak: number;
  seasonLevel: number;
}

const volumeOf = (workout: WorkoutLog): number => {
  const computed = workout.exercises.reduce(
    (sum, exercise) => sum + exercise.sets
      .filter(set => set.completed)
      .reduce((setSum, set) => setSum + (set.weight || 0) * (set.reps || 0), 0),
    0
  );
  return computed || workout.totalVolume || 0;
};

const setsOf = (workout: WorkoutLog): number =>
  workout.exercises.reduce(
    (sum, exercise) => sum + exercise.sets.filter(set => set.completed).length,
    0
  );

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'First Steps',
    rarity: 'Common',
    order: 1,
    label: { pl: 'Pierwsze kroki', en: 'First Steps' },
    desc: { pl: 'Ukończ pierwszy trening', en: 'Complete your first workout' },
  },
  {
    id: 'Early Bird',
    rarity: 'Common',
    order: 2,
    label: { pl: 'Ranny ptaszek', en: 'Early Bird' },
    desc: { pl: 'Zacznij trening przed 7:00', en: 'Start a workout before 7:00' },
    title: { pl: 'Ranny Ptaszek', en: 'Early Bird' },
  },
  {
    id: 'Night Owl',
    rarity: 'Common',
    order: 3,
    label: { pl: 'Nocny marek', en: 'Night Owl' },
    desc: { pl: 'Zacznij trening po 22:00', en: 'Start a workout after 22:00' },
    title: { pl: 'Nocny Marek', en: 'Night Owl' },
  },
  {
    id: 'Heavy Lifter',
    rarity: 'Rare',
    order: 4,
    label: { pl: 'Ciężki zawodnik', en: 'Heavy Lifter' },
    desc: { pl: 'Podnieś ponad 1000 kg w jednym treningu', en: 'Lift over 1,000 kg in one workout' },
    title: { pl: 'Ciężarowiec', en: 'Iron Lifter' },
  },
  {
    id: 'Weekly Warrior',
    rarity: 'Rare',
    order: 5,
    label: { pl: 'Wojownik tygodnia', en: 'Weekly Warrior' },
    desc: { pl: 'Ukończ 3 treningi w jednym tygodniu', en: 'Complete 3 workouts in one week' },
    title: { pl: 'Regularny', en: 'Steady' },
  },
  {
    id: 'Streak 7',
    rarity: 'Rare',
    order: 6,
    label: { pl: 'Seria 7 dni', en: '7-Day Streak' },
    desc: { pl: 'Utrzymaj serię przez 7 dni', en: 'Keep a 7-day streak' },
    title: { pl: 'Niezłomny', en: 'Unbroken' },
  },
  {
    id: 'PR Hunter',
    rarity: 'Epic',
    order: 7,
    label: { pl: 'Łowca rekordów', en: 'PR Hunter' },
    desc: { pl: 'Pobij rekord życiowy', en: 'Set a personal record' },
    title: { pl: 'Łowca Rekordów', en: 'Record Hunter' },
  },
  {
    id: 'Iron Month',
    rarity: 'Epic',
    order: 8,
    label: { pl: 'Żelazny miesiąc', en: 'Iron Month' },
    desc: { pl: '12 treningów w 30 dni', en: '12 workouts in 30 days' },
    title: { pl: 'Żelazny', en: 'Ironclad' },
  },
  {
    id: 'Volume King',
    rarity: 'Epic',
    order: 9,
    label: { pl: 'Władca objętości', en: 'Volume King' },
    desc: { pl: '5000 kg objętości w jednym treningu', en: '5,000 kg volume in one workout' },
    title: { pl: 'Władca Objętości', en: 'Volume King' },
  },
  {
    id: 'Plan Master',
    rarity: 'Epic',
    order: 10,
    label: { pl: 'Architekt planu', en: 'Plan Master' },
    desc: { pl: 'Ukończ 5 treningów z podpowiedzianego planu', en: 'Complete 5 suggested-plan workouts' },
    title: { pl: 'Architekt Planu', en: 'Plan Architect' },
  },
  {
    id: 'Streak 30',
    rarity: 'Epic',
    order: 11,
    label: { pl: 'Seria 30 dni', en: '30-Day Streak' },
    desc: { pl: 'Utrzymaj serię przez 30 dni', en: 'Keep a 30-day streak' },
    title: { pl: 'Legenda Serii', en: 'Streak Legend' },
  },
  {
    id: 'Century Club',
    rarity: 'Legendary',
    order: 12,
    label: { pl: 'Klub setki', en: 'Century Club' },
    desc: { pl: 'Wykonaj łącznie 100 serii', en: 'Complete 100 sets in total' },
    title: { pl: 'Setman', en: 'Centurion' },
  },
  {
    id: 'Season Champion',
    rarity: 'Legendary',
    order: 13,
    label: { pl: 'Mistrz sezonu', en: 'Season Champion' },
    desc: { pl: 'Osiągnij 30. poziom sezonu', en: 'Reach season level 30' },
    title: { pl: 'Mistrz Sezonu', en: 'Season Champion' },
  },
];

const BY_ID = new Map(ACHIEVEMENTS.map(achievement => [achievement.id, achievement]));

export const getAchievement = (id: string): AchievementDefinition | undefined => BY_ID.get(id);

export const getAchievementTitle = (
  id: string | null | undefined,
  locale: AchievementLocale
): string | null => {
  if (!id) return null;
  const achievement = BY_ID.get(id);
  if (!achievement?.title) return null;
  return achievement.title[locale];
};

export const achievementRarityColor = (rarity: ItemRarity): string => {
  switch (rarity) {
    case 'Legendary': return '#d4ff3f';
    case 'Epic': return '#e6e6e6';
    case 'Rare': return '#9fd4ff';
    default: return '#8a8a8a';
  }
};

const RARITY_RANK: Record<ItemRarity, number> = {
  Common: 0,
  Rare: 1,
  Epic: 2,
  Legendary: 3,
};

/** Najlepszy dostępny tytuł, gdy gracz nie wybrał jeszcze żadnego. */
export const getDefaultTitle = (
  owned: string[],
  locale: AchievementLocale
): string | null => {
  const ownedSet = new Set(owned);
  const best = ACHIEVEMENTS
    .filter(achievement => ownedSet.has(achievement.id) && achievement.title)
    .sort((a, b) => (RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity]) || (a.order - b.order))[0];
  return best?.title?.[locale] ?? null;
};

export const buildAchievementContext = ({
  workoutLogs,
  streak,
  seasonLevel,
  now = new Date(),
}: {
  workoutLogs: WorkoutLog[];
  streak: number;
  seasonLevel: number;
  now?: Date;
}): AchievementContext => {
  const weekStart = weekStartKey(now);
  const weekLogs = getWeekLogs(workoutLogs, weekStart);
  const thirtyDaysAgo = now.getTime() - 30 * 86_400_000;

  return {
    workoutCount: workoutLogs.length,
    totalSets: workoutLogs.reduce((sum, workout) => sum + setsOf(workout), 0),
    totalVolume: workoutLogs.reduce((sum, workout) => sum + volumeOf(workout), 0),
    bestVolume: workoutLogs.reduce((best, workout) => Math.max(best, volumeOf(workout)), 0),
    prCount: workoutLogs.reduce((sum, workout) => sum + (workout.prs?.length ?? 0), 0),
    weekWorkouts: weekLogs.length,
    last30Workouts: workoutLogs.filter(workout => (
      new Date(workout.completedAt).getTime() >= thirtyDaysAgo
    )).length,
    planWorkouts: workoutLogs.filter(isSuggestedPlanWorkout).length,
    earlyWorkouts: workoutLogs.filter(workout => new Date(workout.startedAt).getHours() < 7).length,
    lateWorkouts: workoutLogs.filter(workout => new Date(workout.startedAt).getHours() >= 22).length,
    streak,
    seasonLevel,
  };
};

const checks: Record<string, (context: AchievementContext) => boolean> = {
  'First Steps': context => context.workoutCount >= 1,
  'Early Bird': context => context.earlyWorkouts >= 1,
  'Night Owl': context => context.lateWorkouts >= 1,
  'Heavy Lifter': context => context.bestVolume > 1000,
  'Weekly Warrior': context => context.weekWorkouts >= 3,
  'Streak 7': context => context.streak >= 7,
  'PR Hunter': context => context.prCount >= 1,
  'Iron Month': context => context.last30Workouts >= 12,
  'Volume King': context => context.bestVolume >= 5000,
  'Plan Master': context => context.planWorkouts >= 5,
  'Streak 30': context => context.streak >= 30,
  'Century Club': context => context.totalSets >= 100,
  'Season Champion': context => context.seasonLevel >= 30,
};

/**
 * Zwraca identyfikatory nowo zdobytych osiągnięć (bez tych już posiadanych).
 */
export const evaluateAchievements = (
  context: AchievementContext,
  owned: string[]
): string[] => {
  const ownedSet = new Set(owned);
  return ACHIEVEMENTS
    .filter(achievement => !ownedSet.has(achievement.id))
    .filter(achievement => checks[achievement.id]?.(context) === true)
    .sort((a, b) => a.order - b.order)
    .map(achievement => achievement.id);
};

export const sortAchievements = (ids: string[]): string[] =>
  [...ids].sort((a, b) => (getAchievement(a)?.order ?? 99) - (getAchievement(b)?.order ?? 99));
