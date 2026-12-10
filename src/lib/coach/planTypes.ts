import type {
  CoachEquipment,
  CoachGoal,
  CoachLevel,
  CoachLocale,
  CoachMuscle,
} from './types';

export interface PlanExercise {
  name: string;
  muscle: CoachMuscle;
  sets: number;
  reps: number;
}

export interface WorkoutPlanSuggestion {
  title: string;
  summary: string;
  focus: CoachMuscle[];
  exercises: PlanExercise[];
  warning?: string;
  source: 'local' | 'llm';
  model?: string;
}

/**
 * Kontekst wysyłany do modelu przy układaniu planu. Zawiera tylko wybrane
 * partie i zagregowane liczby — bez e-maila, nazwy użytkownika i notatek.
 */
export interface PlanRequestContext {
  version: 1;
  locale: CoachLocale;
  muscles: CoachMuscle[];
  goal: CoachGoal;
  level: CoachLevel;
  equipment: CoachEquipment;
  daysPerWeek: number;
  muscleSets: Partial<Record<CoachMuscle, number>>;
  daysSinceMuscle: Partial<Record<CoachMuscle, number | null>>;
}
