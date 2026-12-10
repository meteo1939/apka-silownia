import { foodName, getFoodByName, macrosForPortion } from '../nutrition/foods';
import type { MealItem, MealPlanSuggestion, MealSlot, MealSuggestion } from './types';

const FORBIDDEN = /(diagnoz|chorob|chorobę|lek\b|gwarantuj|100\s*%|głodówk|starvation|diagnos|disease|guarantee|cure)/i;

const SLOTS: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'snack'];

const isString = (value: unknown, min: number, max: number): value is string =>
  typeof value === 'string' && value.trim().length >= min && value.trim().length <= max;

const round1 = (value: number): number => Math.round(value * 10) / 10;

const parseMeal = (raw: unknown, locale: 'pl' | 'en'): MealSuggestion | null => {
  if (!raw || typeof raw !== 'object') return null;
  const value = raw as Record<string, unknown>;
  const title = isString(value.name, 2, 80)
    ? value.name.trim()
    : isString(value.title, 2, 80)
      ? value.title.trim()
      : '';
  if (!title) return null;
  if (!Array.isArray(value.items) || value.items.length < 1 || value.items.length > 6) return null;

  const description = isString(value.description, 1, 200)
    ? value.description.trim()
    : '';
  const slot = typeof value.slot === 'string' && (SLOTS as string[]).includes(value.slot)
    ? value.slot as MealSlot
    : 'snack';

  const seen = new Set<string>();
  const items: MealItem[] = [];
  let calories = 0;
  let protein = 0;
  let carbs = 0;
  let fat = 0;

  for (const entry of value.items) {
    if (!entry || typeof entry !== 'object') continue;
    const item = entry as Record<string, unknown>;
    const rawName = isString(item.food, 2, 80)
      ? item.food
      : isString(item.name, 2, 80)
        ? item.name
        : '';
    const food = getFoodByName(rawName);
    if (!food || seen.has(food.id)) continue;

    const grams = typeof item.grams === 'number' ? Math.round(item.grams) : 0;
    if (grams < 5 || grams > 400) continue;

    const macros = macrosForPortion(food, grams);
    seen.add(food.id);
    items.push({
      foodId: food.id,
      name: foodName(food, locale),
      grams,
      calories: round1(macros.calories),
      protein: round1(macros.protein),
      carbs: round1(macros.carbs),
      fat: round1(macros.fat),
    });
    calories += macros.calories;
    protein += macros.protein;
    carbs += macros.carbs;
    fat += macros.fat;
  }

  if (items.length === 0) return null;
  if (calories < 150 || calories > 1400) return null;
  if (protein < 3) return null;

  return {
    id: `llm-${title.toLowerCase().replace(/\s+/g, '-').slice(0, 40)}`,
    title,
    description,
    slot,
    items,
    calories: Math.round(calories),
    protein: round1(protein),
    carbs: round1(carbs),
    fat: round1(fat),
    source: 'llm',
  };
};

/**
 * Waliduje odpowiedź modelu. Nazwy produktów muszą pochodzić z lokalnego
 * katalogu, a makro jest liczone po naszej stronie — model nie może go wymyślić.
 */
export const parseMealPlanPayload = (
  payload: unknown,
  locale: 'pl' | 'en'
): MealPlanSuggestion | null => {
  if (!payload || typeof payload !== 'object') return null;
  const value = payload as Record<string, unknown>;
  if (!isString(value.title, 1, 90)) return null;
  if (!isString(value.summary, 1, 300)) return null;
  if (!Array.isArray(value.meals) || value.meals.length < 1 || value.meals.length > 3) return null;

  const warning = typeof value.warning === 'string' ? value.warning.trim() : undefined;
  if (warning !== undefined && (warning.length < 1 || warning.length > 240)) return null;

  const meals: MealSuggestion[] = [];
  for (const entry of value.meals) {
    const meal = parseMeal(entry, locale);
    if (!meal) continue;
    meals.push(meal);
  }
  if (meals.length === 0) return null;

  const text = [
    value.title,
    value.summary,
    ...meals.flatMap(meal => [meal.title, meal.description, ...meal.items.map(item => item.name)]),
  ].join(' ');
  if (FORBIDDEN.test(text)) return null;

  return {
    title: value.title.trim(),
    summary: value.summary.trim(),
    meals,
    warning,
    source: 'llm',
  };
};
