import { calculateBMR } from '../nutrition';
import { addMacros, mealMacros, roundMacros, type Macros } from '../nutrition';
import { calculateTargets } from '../onboarding';
import type { OnboardingData } from '../workoutStorage';
import type { DietTargets, RemainingDiet } from './types';

/**
 * Cele dnia są liczone z aktualnej masy ciała i wzrostu oraz celu i liczby
 * dni treningowych z onboardingu. Dzięki temu zmiana wagi od razu zmienia
 * zapotrzebowanie kaloryczne i makroskładniki.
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

  const calculated = onboarding
    ? calculateTargets(safeWeight, safeHeight, onboarding.goal, onboarding.daysPerWeek)
    : null;

  const calories = calculated?.targetCalories ?? fallbackCalories;
  const protein = calculated?.protein ?? Math.round(safeWeight * 2);
  const fat = calculated?.fat ?? Math.round(safeWeight * 1);
  const carbs = calculated?.carbs
    ?? Math.max(0, Math.round((calories - protein * 4 - fat * 9) / 4));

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
