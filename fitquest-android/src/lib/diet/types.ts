export type DietPreference =
  | 'balanced'
  | 'high_protein'
  | 'vegetarian'
  | 'vegan'
  | 'low_carb';

export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface DietTargets {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface RemainingDiet {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface MealItem {
  foodId: string;
  name: string;
  grams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface MealSuggestion {
  id: string;
  title: string;
  description: string;
  slot: MealSlot;
  items: MealItem[];
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  source: 'local' | 'llm';
}

export interface MealPlanSuggestion {
  title: string;
  summary: string;
  meals: MealSuggestion[];
  warning?: string;
  source: 'llm';
}

/** Kontekst AI: wyłącznie zagregowane liczby, bez nazw posiłków i notatek. */
export interface MealRequestContext {
  version: 1;
  locale: 'pl' | 'en';
  goal: 'mass' | 'cut' | 'maintain';
  preference: DietPreference;
  remainingCalories: number;
  remainingProtein: number;
  remainingCarbs: number;
  remainingFat: number;
  mealsToday: number;
}

export interface MealEstimate {
  name: string;
  items: MealItem[];
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  unmatched: string[];
}
