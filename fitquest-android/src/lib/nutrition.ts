export interface Macros {
  protein: number;
  carbs: number;
  fat: number;
}

/** Age used when the profile does not collect a birth date (Mifflin-St Jeor). */
export const DEFAULT_BMR_AGE = 30;

/**
 * Mifflin-St Jeor basal metabolic rate for men, in kcal/day.
 * Height in centimetres, weight in kilograms.
 */
export const calculateBMR = (weight: number, height: number, age: number = DEFAULT_BMR_AGE) => {
  const safeWeight = Number.isFinite(weight) && weight > 0 ? weight : 70;
  const safeHeight = Number.isFinite(height) && height > 0 ? height : 175;
  const safeAge = Number.isFinite(age) && age > 0 ? age : DEFAULT_BMR_AGE;
  return Math.round(10 * safeWeight + 6.25 * safeHeight - 5 * safeAge + 5);
};

const MACRO_PATTERN = /\|P:(\d+(?:\.\d+)?)g,C:(\d+(?:\.\d+)?)g,F:(\d+(?:\.\d+)?)g/i;

/**
 * Reads the legacy `|P:..g,C:..g,F:..g` suffix embedded in a meal name.
 * New rows store macros in dedicated database columns; this parser keeps old
 * rows and offline drafts working.
 */
export const parseMacros = (name: string): Macros => {
  const match = name.match(MACRO_PATTERN);
  if (!match) return { protein: 0, carbs: 0, fat: 0 };

  return {
    protein: Number.parseFloat(match[1]) || 0,
    carbs: Number.parseFloat(match[2]) || 0,
    fat: Number.parseFloat(match[3]) || 0,
  };
};

export const roundMacros = (macros: Macros): Macros => ({
  protein: Math.round(macros.protein * 10) / 10,
  carbs: Math.round(macros.carbs * 10) / 10,
  fat: Math.round(macros.fat * 10) / 10,
});

export const addMacros = (a: Macros, b: Macros): Macros => ({
  protein: a.protein + b.protein,
  carbs: a.carbs + b.carbs,
  fat: a.fat + b.fat,
});

export interface MealMacroLike {
  name: string;
  protein?: number;
  carbs?: number;
  fat?: number;
}

/**
 * Makra posiłku: dedykowane kolumny mają pierwszeństwo, a stare wiersze
 * (i wpisy offline) czytamy z sufiksu w nazwie.
 */
export const mealMacros = (meal: MealMacroLike): Macros => {
  if (
    typeof meal.protein === 'number' &&
    typeof meal.carbs === 'number' &&
    typeof meal.fat === 'number'
  ) {
    return { protein: meal.protein, carbs: meal.carbs, fat: meal.fat };
  }
  return parseMacros(meal.name);
};

/** Formats the compact suffix used by quick-add and legacy meal rows. */
export const macroSuffix = (macros: Macros): string => (
  `|P:${macros.protein}g,C:${macros.carbs}g,F:${macros.fat}g`
);
