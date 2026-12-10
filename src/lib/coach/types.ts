export type CoachLocale = 'pl' | 'en';

export type CoachGoal = 'mass' | 'cut' | 'maintain';

export type CoachEquipment = 'none' | 'dumbbells' | 'full_gym';

export type CoachLevel = 'beginner' | 'intermediate' | 'advanced';

export type CoachMuscle = 'Chest' | 'Back' | 'Legs' | 'Arms' | 'Core' | 'Shoulders';

export interface CoachMeal {
  name: string;
  calories: number;
  protein?: number;
  carbs?: number;
  fat?: number;
}

/** Minimalny, niezależny od Supabase zestaw danych wejściowych. */
export interface CoachUser {
  weight: number;
  height: number;
  streak: number;
  meals?: CoachMeal[];
}

/**
 * Zagregowany kontekst wysyłany do modelu. Nie zawiera nazwy użytkownika,
 * adresu e-mail, notatek, nazw posiłków ani identyfikatorów.
 */
export interface CoachContext {
  version: 1;
  locale: CoachLocale;
  weekKey: string;
  goal: CoachGoal;
  level: CoachLevel;
  equipment: CoachEquipment;
  daysPerWeek: number;
  targetCalories: number;
  targetProtein: number;
  weightKg: number;
  heightCm: number;
  bmi: number;
  streak: number;
  workoutsThisWeek: number;
  totalVolume: number;
  totalSets: number;
  muscleSets: Partial<Record<CoachMuscle, number>>;
  daysSinceMuscle: Partial<Record<CoachMuscle, number | null>>;
  lastWorkoutDaysAgo: number | null;
  weightChange7d: number | null;
  todayCalories: number;
  todayProtein: number;
  prCount7d: number;
}

export interface CoachInsight {
  headline: string;
  summary: string;
  actions: string[];
  warning?: string;
  source: 'rules' | 'llm';
  generatedAt?: string;
  model?: string;
}

export const COACH_MUSCLES: CoachMuscle[] = [
  'Chest',
  'Back',
  'Legs',
  'Arms',
  'Core',
  'Shoulders',
];

export const MUSCLE_LABELS: Record<CoachMuscle, { pl: string; en: string }> = {
  Chest: { pl: 'klatka', en: 'chest' },
  Back: { pl: 'plecy', en: 'back' },
  Legs: { pl: 'nogi', en: 'legs' },
  Arms: { pl: 'ramiona', en: 'arms' },
  Core: { pl: 'brzuch', en: 'core' },
  Shoulders: { pl: 'barki', en: 'shoulders' },
};
