import { EXERCISE_DB, type ExerciseDefinition } from '../exercises';
import {
  COACH_MUSCLES,
  type CoachContext,
  type CoachEquipment,
  type CoachGoal,
  type CoachLevel,
  type CoachLocale,
  type CoachMuscle,
} from '../coach/types';
import type { PlanRequestContext, WorkoutPlanSuggestion } from '../coach/planTypes';

const EQUIPMENT_RANK: Record<CoachEquipment, number> = {
  none: 0,
  dumbbells: 1,
  full_gym: 2,
};

const MUSCLE_LABELS: Record<CoachMuscle, { pl: string; en: string }> = {
  Chest: { pl: 'klatka', en: 'chest' },
  Back: { pl: 'plecy', en: 'back' },
  Legs: { pl: 'nogi', en: 'legs' },
  Arms: { pl: 'ramiona', en: 'arms' },
  Core: { pl: 'brzuch', en: 'core' },
  Shoulders: { pl: 'barki', en: 'shoulders' },
};

const GOAL_LABELS: Record<CoachGoal, { pl: string; en: string }> = {
  mass: { pl: 'masa', en: 'muscle gain' },
  cut: { pl: 'redukcja', en: 'fat loss' },
  maintain: { pl: 'utrzymanie', en: 'maintenance' },
};

const LEVEL_LABELS: Record<CoachLevel, { pl: string; en: string }> = {
  beginner: { pl: 'początkujący', en: 'beginner' },
  intermediate: { pl: 'średni', en: 'intermediate' },
  advanced: { pl: 'zaawansowany', en: 'advanced' },
};

const EQUIPMENT_LABELS: Record<CoachEquipment, { pl: string; en: string }> = {
  none: { pl: 'masa ciała', en: 'bodyweight' },
  dumbbells: { pl: 'hantle', en: 'dumbbells' },
  full_gym: { pl: 'siłownia', en: 'full gym' },
};

const uniqueMuscles = (muscles: CoachMuscle[]): CoachMuscle[] => {
  const seen = new Set<CoachMuscle>();
  return muscles.filter(muscle => {
    if (!COACH_MUSCLES.includes(muscle) || seen.has(muscle)) return false;
    seen.add(muscle);
    return true;
  });
};

const rotate = <T,>(items: T[], offset: number): T[] => {
  if (items.length === 0) return items;
  const shift = ((offset % items.length) + items.length) % items.length;
  return [...items.slice(shift), ...items.slice(0, shift)];
};

const orderCandidates = (candidates: ExerciseDefinition[], variant: number): ExerciseDefinition[] => {
  const compounds = candidates.filter(candidate => candidate.compound);
  const isolation = candidates.filter(candidate => !candidate.compound);
  return [
    ...rotate(compounds, variant),
    ...rotate(isolation, variant),
  ];
};

export const exercisesForMuscles = (
  muscles: CoachMuscle[],
  equipment: CoachEquipment,
): ExerciseDefinition[] => {
  const maxRank = EQUIPMENT_RANK[equipment];
  const selected = new Set(uniqueMuscles(muscles));
  return EXERCISE_DB.filter(exercise => (
    selected.has(exercise.muscle) && EQUIPMENT_RANK[exercise.equipment] <= maxRank
  ));
};

export interface LocalPlanInput {
  muscles: CoachMuscle[];
  goal: CoachGoal;
  level: CoachLevel;
  equipment: CoachEquipment;
  locale: CoachLocale;
  variant?: number;
}

export const buildLocalPlan = (input: LocalPlanInput): WorkoutPlanSuggestion | null => {
  const muscles = uniqueMuscles(input.muscles);
  if (muscles.length === 0) return null;

  const available = exercisesForMuscles(muscles, input.equipment);
  if (available.length === 0) return null;

  const variant = Math.max(0, Math.floor(input.variant ?? 0));
  const queues = new Map<CoachMuscle, ExerciseDefinition[]>();
  for (const muscle of muscles) {
    queues.set(muscle, orderCandidates(
      available.filter(exercise => exercise.muscle === muscle),
      variant,
    ));
  }

  const targetCount = Math.min(6, Math.max(3, muscles.length + 3 - (input.level === 'beginner' ? 1 : 0)));
  const picked: ExerciseDefinition[] = [];
  let added = true;
  while (picked.length < targetCount && added) {
    added = false;
    for (const muscle of muscles) {
      const queue = queues.get(muscle);
      if (!queue || queue.length === 0) continue;
      const next = queue.shift();
      if (!next) continue;
      picked.push(next);
      added = true;
      if (picked.length >= targetCount) break;
    }
  }

  if (picked.length < 2) return null;

  const baseSets = input.level === 'advanced' ? 4 : 3;
  const baseReps = input.goal === 'mass' ? 8 : input.goal === 'cut' ? 15 : 12;
  const exercises = picked.map(exercise => {
    const isPlank = exercise.name.startsWith('Plank');
    const reps = exercise.muscle === 'Core'
      ? (isPlank ? 30 : 20)
      : (exercise.compound ? baseReps : Math.min(20, baseReps + 2));
    return {
      name: exercise.name,
      muscle: exercise.muscle,
      sets: exercise.compound ? baseSets : Math.max(3, baseSets - 1),
      reps,
    };
  });

  const locale = input.locale;
  const focusLabels = muscles.map(muscle => MUSCLE_LABELS[muscle][locale]);
  const totalSets = exercises.reduce((sum, exercise) => sum + exercise.sets, 0);
  const exerciseWord = locale === 'pl'
    ? (exercises.length === 1 ? 'ćwiczenie' : 'ćwiczeń')
    : (exercises.length === 1 ? 'exercise' : 'exercises');
  const setWord = locale === 'pl'
    ? (totalSets === 1 ? 'seria' : 'serii')
    : (totalSets === 1 ? 'set' : 'sets');

  return {
    title: locale === 'pl'
      ? `Trening: ${focusLabels.join(' + ')}`
      : `Workout: ${focusLabels.join(' + ')}`,
    summary: locale === 'pl'
      ? `Plan na dziś: ${exercises.length} ${exerciseWord}, ${totalSets} ${setWord}. Dobrany do celu „${GOAL_LABELS[input.goal].pl}”, poziomu „${LEVEL_LABELS[input.level].pl}” i sprzętu: ${EQUIPMENT_LABELS[input.equipment].pl}.`
      : `Today's plan: ${exercises.length} ${exerciseWord}, ${totalSets} ${setWord}. Matched to your ${GOAL_LABELS[input.goal].en} goal, ${LEVEL_LABELS[input.level].en} level and ${EQUIPMENT_LABELS[input.equipment].en} equipment.`,
    focus: muscles,
    exercises,
    warning: locale === 'pl'
      ? 'To nie jest porada medyczna. Przy bólu lub kontuzji przerwij trening i skonsultuj się ze specjalistą.'
      : 'This is not medical advice. If you feel pain or have an injury, stop and consult a specialist.',
    source: 'local',
  };
};

export const buildPlanRequestContext = (
  coach: CoachContext,
  muscles: CoachMuscle[],
): PlanRequestContext => ({
  version: 1,
  locale: coach.locale,
  muscles: uniqueMuscles(muscles),
  goal: coach.goal,
  level: coach.level,
  equipment: coach.equipment,
  daysPerWeek: coach.daysPerWeek,
  muscleSets: coach.muscleSets,
  daysSinceMuscle: coach.daysSinceMuscle,
});
