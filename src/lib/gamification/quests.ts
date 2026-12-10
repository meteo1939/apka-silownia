import type { WorkoutLog } from '../workoutStorage';
import { addDays, parseDateKey, startOfWeek, toDateKey } from './gamification';

export type QuestLocale = 'pl' | 'en';

export type QuestMetric =
  | 'workouts'
  | 'sets'
  | 'volume'
  | 'prs'
  | 'muscleGroups'
  | 'activeDays'
  | 'coreSets'
  | 'legSets'
  | 'planWorkouts'
  | 'streak';

export interface QuestDefinition {
  id: string;
  metric: QuestMetric;
  target: number;
  xp: number;
  coins: number;
  label: Record<QuestLocale, string>;
  desc: Record<QuestLocale, string>;
}

export interface WeeklyQuest extends QuestDefinition {
  /** Klucz tygodnia, do którego należy wyzwanie. */
  weekStart: string;
}

export interface QuestStatus {
  quest: WeeklyQuest;
  progress: number;
  done: boolean;
  claimed: boolean;
  claimable: boolean;
}

export const WEEKLY_CHEST_ID = '__weekly__';

const QUEST_POOL: QuestDefinition[] = [
  {
    id: 'workouts3',
    metric: 'workouts',
    target: 3,
    xp: 90,
    coins: 45,
    label: { pl: 'Rozgrzewka tygodnia', en: 'Week warm-up' },
    desc: { pl: 'Ukończ 3 treningi', en: 'Complete 3 workouts' },
  },
  {
    id: 'sets45',
    metric: 'sets',
    target: 45,
    xp: 80,
    coins: 40,
    label: { pl: 'Objętość serii', en: 'Set volume' },
    desc: { pl: 'Wykonaj 45 serii', en: 'Complete 45 sets' },
  },
  {
    id: 'volume15000',
    metric: 'volume',
    target: 15_000,
    xp: 100,
    coins: 50,
    label: { pl: 'Ciężki tydzień', en: 'Heavy week' },
    desc: { pl: 'Podnieś łącznie 15 000 kg', en: 'Lift 15,000 kg in total' },
  },
  {
    id: 'prs2',
    metric: 'prs',
    target: 2,
    xp: 110,
    coins: 55,
    label: { pl: 'Łowca rekordów', en: 'Record hunter' },
    desc: { pl: 'Pobij 2 rekordy życiowe', en: 'Set 2 personal records' },
  },
  {
    id: 'muscles4',
    metric: 'muscleGroups',
    target: 4,
    xp: 70,
    coins: 35,
    label: { pl: 'Pełny wachlarz', en: 'Full range' },
    desc: { pl: 'Trenuj 4 różne partie mięśni', en: 'Train 4 different muscle groups' },
  },
  {
    id: 'days3',
    metric: 'activeDays',
    target: 3,
    xp: 90,
    coins: 45,
    label: { pl: 'Regularność', en: 'Consistency' },
    desc: { pl: 'Trenuj w 3 różne dni', en: 'Train on 3 different days' },
  },
  {
    id: 'core15',
    metric: 'coreSets',
    target: 15,
    xp: 70,
    coins: 35,
    label: { pl: 'Stalowy korpus', en: 'Steel core' },
    desc: { pl: 'Wykonaj 15 serii na brzuch', en: 'Complete 15 core sets' },
  },
  {
    id: 'legs15',
    metric: 'legSets',
    target: 15,
    xp: 70,
    coins: 35,
    label: { pl: 'Fundament nóg', en: 'Leg foundation' },
    desc: { pl: 'Wykonaj 15 serii na nogi', en: 'Complete 15 leg sets' },
  },
  {
    id: 'plan2',
    metric: 'planWorkouts',
    target: 2,
    xp: 100,
    coins: 50,
    label: { pl: 'Zgodnie z planem', en: 'Plan follower' },
    desc: { pl: 'Ukończ 2 treningi z podpowiedzianego planu', en: 'Complete 2 suggested-plan workouts' },
  },
  {
    id: 'streak3',
    metric: 'streak',
    target: 3,
    xp: 60,
    coins: 60,
    label: { pl: 'Seria bez wymówek', en: 'No-excuses streak' },
    desc: { pl: 'Utrzymaj serię 3 dni', en: 'Keep a 3-day streak' },
  },
];

/** Ćwiczenia liczone jako praca nad daną partią. */
const CORE = 'Core';
const LEGS = 'Legs';

/** Identyfikator planu zapisywany przy starcie z podpowiedzi. */
export const SUGGESTED_PLAN_ID = 'suggested_plan';

/**
 * Trening z podpowiedzianego planu liczy się jako zrealizowany, gdy ukończono
 * co najmniej 80% zaplanowanych serii (a nie tylko rozpoczęto sesję).
 */
export const isSuggestedPlanWorkout = (workout: WorkoutLog): boolean => {
  if (workout.planId !== SUGGESTED_PLAN_ID) return false;
  const total = workout.exercises.reduce((sum, exercise) => sum + exercise.sets.length, 0);
  if (total === 0) return false;
  const done = workout.exercises.reduce(
    (sum, exercise) => sum + exercise.sets.filter(set => set.completed).length,
    0
  );
  return done / total >= 0.8;
};

export const getWeekLogs = (logs: WorkoutLog[], weekStart: string): WorkoutLog[] => {
  const start = parseDateKey(weekStart).getTime();
  const end = addDays(parseDateKey(weekStart), 7).getTime();
  return logs.filter(workout => {
    const completed = new Date(workout.completedAt).getTime();
    return Number.isFinite(completed) && completed >= start && completed < end;
  });
};

const completedSets = (workout: WorkoutLog): number =>
  workout.exercises.reduce(
    (sum, exercise) => sum + exercise.sets.filter(set => set.completed).length,
    0
  );

const workoutVolume = (workout: WorkoutLog): number => {
  const computed = workout.exercises.reduce(
    (sum, exercise) => sum + exercise.sets
      .filter(set => set.completed)
      .reduce((setSum, set) => setSum + (set.weight || 0) * (set.reps || 0), 0),
    0
  );
  return computed || workout.totalVolume || 0;
};

const muscleSets = (logs: WorkoutLog[], muscle: string): number =>
  logs.reduce((sum, workout) => sum + workout.exercises
    .filter(exercise => exercise.muscle === muscle)
    .reduce((setSum, exercise) => setSum + exercise.sets.filter(set => set.completed).length, 0), 0);

export const getTrainedMuscles = (logs: WorkoutLog[]): string[] => {
  const muscles = new Set<string>();
  for (const workout of logs) {
    for (const exercise of workout.exercises) {
      if (exercise.sets.some(set => set.completed)) muscles.add(exercise.muscle);
    }
  }
  return Array.from(muscles);
};

export const getQuestProgress = (
  quest: QuestDefinition,
  logs: WorkoutLog[],
  streak: number
): number => {
  switch (quest.metric) {
    case 'workouts':
      return logs.length;
    case 'sets':
      return logs.reduce((sum, workout) => sum + completedSets(workout), 0);
    case 'volume':
      return Math.round(logs.reduce((sum, workout) => sum + workoutVolume(workout), 0));
    case 'prs':
      return logs.reduce((sum, workout) => sum + (workout.prs?.length ?? 0), 0);
    case 'muscleGroups':
      return getTrainedMuscles(logs).length;
    case 'activeDays':
      return new Set(logs.map(workout => toDateKey(new Date(workout.completedAt)))).size;
    case 'coreSets':
      return muscleSets(logs, CORE);
    case 'legSets':
      return muscleSets(logs, LEGS);
    case 'planWorkouts':
      return logs.filter(isSuggestedPlanWorkout).length;
    case 'streak':
      return streak;
    default:
      return 0;
  }
};

const selectionOffset = (weekStart: string): number => {
  const start = parseDateKey(weekStart).getTime();
  if (!Number.isFinite(start)) return 0;
  // Stabilny wybór w obrębie tygodnia, inny dla kolejnych tygodni.
  return Math.floor((start - Date.UTC(2024, 0, 1)) / 86_400_000) % QUEST_POOL.length;
};

/**
 * Trzy wyzwania na tydzień, wybierane deterministycznie z puli. Ten sam
 * tydzień daje te same wyzwania na każdym urządzeniu.
 */
export const getWeeklyQuests = (
  weekStart: string,
  locale: QuestLocale = 'pl'
): WeeklyQuest[] => {
  const offset = selectionOffset(weekStart);
  const picks = [0, 3, 6].map(step => (offset + step) % QUEST_POOL.length);
  void locale;
  return Array.from(new Set(picks)).map(index => ({
    ...QUEST_POOL[index],
    weekStart,
  }));
};

export const getWeekQuestStatus = (
  weekStart: string,
  logs: WorkoutLog[],
  claimed: string[],
  streak: number,
  locale: QuestLocale = 'pl'
): QuestStatus[] => {
  const weekLogs = getWeekLogs(logs, weekStart);
  return getWeeklyQuests(weekStart, locale).map(quest => {
    const progress = Math.min(quest.target, getQuestProgress(quest, weekLogs, streak));
    const done = progress >= quest.target;
    const isClaimed = claimed.includes(quest.id);
    return {
      quest,
      progress,
      done,
      claimed: isClaimed,
      claimable: done && !isClaimed,
    };
  });
};

export const isWeeklyChestReady = (statuses: QuestStatus[], claimed: string[]): boolean =>
  statuses.length >= 3
  && statuses.every(status => status.done)
  && !claimed.includes(WEEKLY_CHEST_ID);

export const weeklyResetLabel = (weekStart: string, locale: QuestLocale): string => {
  const start = startOfWeek(parseDateKey(weekStart));
  const end = addDays(start, 6);
  const format = (date: Date) => date.toLocaleDateString(locale === 'en' ? 'en-GB' : 'pl-PL', {
    day: '2-digit',
    month: 'short',
  });
  return `${format(start)} – ${format(end)}`;
};
