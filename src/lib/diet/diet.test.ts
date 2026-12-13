import { describe, expect, it } from 'vitest';
import { FOODS, getFoodByName } from '../nutrition/foods';
import { buildLocalMealSuggestions } from './mealPlanner';
import { estimateMealFromText } from './mealParser';
import { parseMealPlanPayload } from './mealPlanValidation';
import { getConsumedMacros, getDietTargets, getRemainingDiet } from './targets';
import { calculateTargets } from '../onboarding';
import type { DietTargets } from './types';

const targets: DietTargets = { calories: 2800, protein: 160, carbs: 350, fat: 80 };

describe('food catalog', () => {
  it('has unique ids and names with complete macros', () => {
    expect(new Set(FOODS.map(food => food.id)).size).toBe(FOODS.length);
    expect(new Set(FOODS.map(food => food.name)).size).toBe(FOODS.length);
    expect(FOODS.every(food => food.caloriesPer100g > 0 && food.defaultGrams > 0)).toBe(true);
  });

  it('looks foods up by exact name', () => {
    expect(getFoodByName('Pierś z kurczaka')?.id).toBe('chicken_breast');
    expect(getFoodByName('pierś z kurczaka')?.id).toBe('chicken_breast');
    expect(getFoodByName('nieistniejący produkt')).toBeUndefined();
  });
});

describe('diet targets', () => {
  const onboarding = {
    goal: 'mass' as const,
    level: 'intermediate' as const,
    daysPerWeek: 3,
    equipment: 'full_gym' as const,
    planId: 'ppl',
    targetCalories: 3000,
    protein: 180,
    carbs: 360,
    fat: 90,
    completedAt: '2026-12-01',
  };

  it('recalculates targets from current body data and onboarding goal', () => {
    const result = getDietTargets(78, 180, onboarding);
    const expected = calculateTargets(78, 180, 'mass', 3);
    expect(result).toEqual({
      calories: expected.targetCalories,
      protein: expected.protein,
      carbs: expected.carbs,
      fat: expected.fat,
    });
  });

  it('changes calorie and protein targets when weight changes', () => {
    const before = getDietTargets(78, 180, onboarding);
    const after = getDietTargets(88, 180, onboarding);
    expect(after.calories).toBeGreaterThan(before.calories);
    expect(after.protein).toBeGreaterThan(before.protein);
    expect(after.calories).not.toBe(onboarding.targetCalories);
  });

  it('computes leftovers from consumed meals', () => {
    const consumed = getConsumedMacros([
      { name: 'A', protein: 40, carbs: 50, fat: 10 },
      { name: 'B |P:10g,C:20g,F:5g' },
    ]);
    expect(consumed).toEqual({ protein: 50, carbs: 70, fat: 15 });
    expect(getRemainingDiet(targets, 900, consumed)).toEqual({
      calories: 1900,
      protein: 110,
      carbs: 280,
      fat: 65,
    });
  });
});

describe('local meal planner', () => {
  it('builds two suggestions that fit the remaining calories', () => {
    const result = buildLocalMealSuggestions({
      remaining: { calories: 2000, protein: 120, carbs: 200, fat: 50 },
      preference: 'balanced',
      locale: 'pl',
      now: new Date(2026, 11, 10, 12),
    });

    expect(result).toHaveLength(2);
    expect(result.every(meal => meal.source === 'local')).toBe(true);
    expect(result.every(meal => meal.calories >= 300 && meal.calories <= 850)).toBe(true);
    expect(result.every(meal => meal.protein > 15)).toBe(true);
    expect(result[0].items.length).toBeGreaterThan(0);
  });

  it('keeps vegan suggestions free of animal products', () => {
    const result = buildLocalMealSuggestions({
      remaining: { calories: 1800, protein: 100, carbs: 220, fat: 50 },
      preference: 'vegan',
      locale: 'pl',
      now: new Date(2026, 11, 10, 13),
    });

    expect(result.length).toBeGreaterThan(0);
    for (const meal of result) {
      for (const item of meal.items) {
        const food = FOODS.find(candidate => candidate.id === item.foodId);
        expect(food?.tags).toContain('vegan');
      }
    }
  });

  it('excludes grains for low-carb suggestions', () => {
    const result = buildLocalMealSuggestions({
      remaining: { calories: 1400, protein: 120, carbs: 40, fat: 60 },
      preference: 'low_carb',
      locale: 'en',
      now: new Date(2026, 11, 10, 18),
    });

    expect(result.length).toBeGreaterThan(0);
    for (const meal of result) {
      for (const item of meal.items) {
        const food = FOODS.find(candidate => candidate.id === item.foodId);
        expect(food?.tags ?? []).not.toContain('grain');
      }
    }
  });

  it('scales a small remaining budget to a light meal', () => {
    const result = buildLocalMealSuggestions({
      remaining: { calories: 260, protein: 30, carbs: 10, fat: 8 },
      preference: 'balanced',
      locale: 'pl',
      now: new Date(2026, 11, 10, 20),
    });

    expect(result.length).toBeGreaterThan(0);
    expect(result[0].calories).toBeLessThan(450);
  });
});

describe('meal parser', () => {
  it('estimates macros from a Polish description with grams', () => {
    const result = estimateMealFromText(
      'pierś z kurczaka 200 g, ryż biały 100 g, oliwa z oliwek 10 g',
      'pl'
    );

    expect(result).not.toBeNull();
    expect(result?.items).toHaveLength(3);
    expect(result?.calories).toBe(778);
    expect(result?.protein).toBe(69);
    expect(result?.carbs).toBe(80);
    expect(result?.fat).toBe(17.8);
  });

  it('counts pieces such as eggs and bananas', () => {
    const eggs = estimateMealFromText('2 jajka', 'pl');
    expect(eggs?.items[0].grams).toBe(100);
    expect(eggs?.calories).toBe(143);

    const banana = estimateMealFromText('1 banan', 'pl');
    expect(banana?.items[0].grams).toBe(120);
  });

  it('understands English names and units', () => {
    const result = estimateMealFromText('chicken breast 150 g, white rice 100 g', 'en');
    expect(result?.items).toHaveLength(2);
    expect(result?.protein).toBeGreaterThan(50);
    expect(result?.name).toContain('Chicken breast');
  });

  it('returns null when nothing matches', () => {
    expect(estimateMealFromText('tajemnicza potrawa', 'pl')).toBeNull();
  });
});

describe('AI meal plan validation', () => {
  it('accepts only catalog foods and recalculates macros locally', () => {
    const plan = parseMealPlanPayload({
      title: 'Propozycje',
      summary: 'Dwie lekkie propozycje.',
      meals: [{
        name: 'Kurczak z ryżem',
        description: 'Prosty obiad.',
        slot: 'lunch',
        items: [
          { food: 'Pierś z kurczaka', grams: 150 },
          { food: 'Ryż biały', grams: 100 },
        ],
      }],
    }, 'pl');

    expect(plan).not.toBeNull();
    expect(plan?.meals[0].calories).toBe(608);
    expect(plan?.meals[0].protein).toBe(53.5);
    expect(plan?.source).toBe('llm');
  });

  it('rejects invented foods and empty meals', () => {
    expect(parseMealPlanPayload({
      title: 'Test',
      summary: 'Test',
      meals: [{ name: 'Test', items: [{ food: 'Smocze mięso', grams: 100 }] }],
    }, 'pl')).toBeNull();

    expect(parseMealPlanPayload({
      title: 'Test',
      summary: 'Test',
      meals: [],
    }, 'pl')).toBeNull();
  });
});
