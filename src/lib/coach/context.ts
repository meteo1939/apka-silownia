import { parseMacros } from '../nutrition';
import { calculateTargets } from '../onboarding';
import type { OnboardingData, WorkoutLog } from '../workoutStorage';
import {
  COACH_MUSCLES,
  type CoachContext,
  type CoachLocale,
  type CoachMeal,
  type CoachMuscle,
  type CoachUser,
} from './types';

const DAY_MS = 24 * 60 * 60 * 1000;

const startOfDay = (value: Date): Date => {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
};

const startOfWeek = (value: Date): Date => {
  const date = startOfDay(value);
  const day = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - day);
  return date;
};

const isoWeekKey = (value: Date): string => {
  const date = new Date(Date.UTC(value.getFullYear(), value.getMonth(), value.getDate()));
  const day = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const week = Math.ceil((((date.getTime() - yearStart.getTime()) / DAY_MS) + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
};

const dayDistance = (from: Date, to: Date): number => (
  Math.max(0, Math.floor((startOfDay(to).getTime() - startOfDay(from).getTime()) / DAY_MS))
);

const completedSets = (workout: WorkoutLog) => workout.exercises.reduce(
  (total, exercise) => total + exercise.sets.filter(set => set.completed).length,
  0
);

const workoutVolume = (workout: WorkoutLog) => workout.exercises.reduce(
  (total, exercise) => total + exercise.sets.reduce(
    (sum, set) => sum + (set.completed ? Math.max(0, set.weight) * Math.max(0, set.reps) : 0),
    0
  ),
  0
);

export interface CoachContextInput {
  user: CoachUser;
  workoutLogs: WorkoutLog[];
  onboarding: OnboardingData | null;
  bodyWeightLog: { date: string; weight: number }[];
  now?: Date;
  locale?: CoachLocale;
}

export const buildCoachContext = ({
  user,
  workoutLogs,
  onboarding,
  bodyWeightLog,
  now = new Date(),
  locale = 'pl',
}: CoachContextInput): CoachContext => {
  const weekStart = startOfWeek(now);
  const weekWorkouts = workoutLogs.filter(workout => {
    const completed = new Date(workout.completedAt);
    return !Number.isNaN(completed.getTime())
      && completed.getTime() >= weekStart.getTime()
      && completed.getTime() <= now.getTime();
  });

  const muscleSets = Object.fromEntries(COACH_MUSCLES.map(muscle => [muscle, 0])) as Record<CoachMuscle, number>;
  const lastTrained: Partial<Record<CoachMuscle, Date>> = {};

  for (const workout of weekWorkouts) {
    for (const exercise of workout.exercises) {
      const muscle = exercise.muscle as CoachMuscle;
      if (!COACH_MUSCLES.includes(muscle)) continue;
      muscleSets[muscle] += exercise.sets.filter(set => set.completed).length;
    }
  }

  for (const workout of workoutLogs) {
    const completed = new Date(workout.completedAt);
    if (Number.isNaN(completed.getTime()) || completed.getTime() > now.getTime()) continue;
    for (const exercise of workout.exercises) {
      const muscle = exercise.muscle as CoachMuscle;
      if (!COACH_MUSCLES.includes(muscle)) continue;
      const hasCompletedSet = exercise.sets.some(set => set.completed);
      if (!hasCompletedSet) continue;
      const current = lastTrained[muscle];
      if (!current || completed.getTime() > current.getTime()) lastTrained[muscle] = completed;
    }
  }

  const daysSinceMuscle = Object.fromEntries(COACH_MUSCLES.map(muscle => {
    const last = lastTrained[muscle];
    return [muscle, last ? dayDistance(last, now) : null];
  })) as Record<CoachMuscle, number | null>;

  const sortedWorkouts = [...workoutLogs]
    .filter(workout => {
      const completed = new Date(workout.completedAt);
      return !Number.isNaN(completed.getTime()) && completed.getTime() <= now.getTime();
    })
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt));

  const lastWorkout = sortedWorkouts[0];
  const lastWorkoutDaysAgo = lastWorkout
    ? dayDistance(new Date(lastWorkout.completedAt), now)
    : null;

  const weights = [...bodyWeightLog]
    .filter(entry => Number.isFinite(entry.weight) && entry.weight > 0)
    .sort((a, b) => a.date.localeCompare(b.date));
  const currentWeight = weights.length ? weights[weights.length - 1].weight : user.weight || 70;
  const weekAgo = new Date(now);
  weekAgo.setDate(weekAgo.getDate() - 7);
  const previousWeight = [...weights]
    .reverse()
    .find(entry => new Date(entry.date).getTime() <= weekAgo.getTime());
  const weightChange7d = previousWeight && previousWeight.date !== weights[weights.length - 1]?.date
    ? Math.round((currentWeight - previousWeight.weight) * 10) / 10
    : null;

  const meals = user.meals ?? [];
  const todayCalories = meals.reduce((sum, meal) => sum + (Number(meal.calories) || 0), 0);
  const todayProtein = meals.reduce((sum, meal: CoachMeal) => (
    sum + (Number(meal.protein) || parseMacros(meal.name).protein || 0)
  ), 0);

  const prCount7d = weekWorkouts.reduce((sum, workout) => sum + (workout.prs?.length ?? 0), 0);
  const height = user.height > 0 ? user.height : 175;
  const bmi = Math.round((currentWeight / ((height / 100) ** 2)) * 10) / 10;
  const calculatedTargets = onboarding
    ? calculateTargets(currentWeight, height, onboarding.goal, onboarding.daysPerWeek)
    : null;

  return {
    version: 1,
    locale,
    weekKey: isoWeekKey(now),
    goal: onboarding?.goal ?? 'maintain',
    level: onboarding?.level ?? 'beginner',
    equipment: onboarding?.equipment ?? 'full_gym',
    daysPerWeek: Math.min(7, Math.max(1, onboarding?.daysPerWeek ?? 3)),
    targetCalories: calculatedTargets?.targetCalories ?? 2200,
    targetProtein: calculatedTargets?.protein ?? 140,
    weightKg: Math.round(currentWeight * 10) / 10,
    heightCm: height,
    bmi,
    streak: Math.max(0, user.streak || 0),
    workoutsThisWeek: weekWorkouts.length,
    totalVolume: Math.round(weekWorkouts.reduce((sum, workout) => sum + workoutVolume(workout), 0)),
    totalSets: weekWorkouts.reduce((sum, workout) => sum + completedSets(workout), 0),
    muscleSets,
    daysSinceMuscle,
    lastWorkoutDaysAgo,
    weightChange7d,
    todayCalories: Math.round(todayCalories),
    todayProtein: Math.round(todayProtein),
    prCount7d,
  };
};

export const coachLocaleFromLanguage = (language: string | undefined): CoachLocale => (
  language === 'en' ? 'en' : 'pl'
);
