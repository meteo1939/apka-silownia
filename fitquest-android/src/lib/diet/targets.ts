import { calculateBMR } from '../nutrition';
import { addMacros, mealMacros, roundMacros, type Macros } from '../nutrition';
import type { OnboardingData } from '../workoutStorage';
import type { DietTargets, RemainingDiet } from './types';

/**
 * Cele dnia: wartości z onboardingu mają pierwszeństwo, a bez onboardingu
 * liczymy je z masy ciała i TDEE (tak samo jak strona Diety).
 */
export const getDietTargets = (
  weight: number | undefined,
  height: number | undefined,
  onboarding: OnboardingData | null
): DietTargets => {
  const safeWeight = Number.isFinite(weight) && (weight || 0) > 0 ? Number(weight) : 70;
  const safeHeight = Number.isFinite(height) && (height || 0) > 0 ? Number(height) : 175;
  const bmr = calculateBMR(safeWeight, safeHeight);
  const fallbackCalories = Math.round(bmr * 1.55);
  const calories = onboarding?.targetCalories || fallbackCalories;
  const protein = onboarding?.protein || Math.round(safeWeight * 2);
  const fat = onboarding?.fat || Math.round(safeWeight * 1);
  const carbs = onboarding?.carbs || Math.max(0, Math.round((calories - protein * 4 - fat * 9) / 4));

  return { calories, protein, carbs, fat };
};

export const getConsumedMacros = (meals: { name: string; protein?: number; carbs?: number; fat?: number }[]): Macros =>
  roundMacros(meals.reduce(
    (total, meal) => addMacros(total, mealMacros(meal)),
    { protein: 0, carbs: 0, fat: 0 }
  ));

export const getRemainingDiet = (
  targets: DietTargets,
  consumedCalories: number,
  consumedMacros: Macros
): RemainingDiet => ({
  calories: Math.max(0, Math.round(targets.calories - consumedCalories)),
  protein: Math.max(0, Math.round(targets.protein - consumedMacros.protein)),
  carbs: Math.max(0, Math.round(targets.carbs - consumedMacros.carbs)),
  fat: Math.max(0, Math.round(targets.fat - consumedMacros.fat)),
});
