import { describe, expect, it } from 'vitest';
import { buildWeeklyReview } from './weeklyReview';
import type { CoachContext } from './types';

const baseContext = (overrides: Partial<CoachContext> = {}): CoachContext => ({
  version: 1,
  locale: 'pl',
  weekKey: '2026-W50',
  goal: 'maintain',
  level: 'intermediate',
  equipment: 'full_gym',
  daysPerWeek: 3,
  targetCalories: 2400,
  targetProtein: 150,
  weightKg: 82.4,
  heightCm: 180,
  bmi: 25.4,
  streak: 12,
  workoutsThisWeek: 3,
  totalVolume: 14200,
  totalSets: 42,
  muscleSets: {
    Chest: 12,
    Back: 10,
    Legs: 4,
    Arms: 6,
    Core: 4,
    Shoulders: 6,
  },
  daysSinceMuscle: {
    Chest: 2,
    Back: 3,
    Legs: 6,
    Arms: 4,
    Core: 5,
    Shoulders: 3,
  },
  lastWorkoutDaysAgo: 1,
  weightChange7d: -0.3,
  todayCalories: 2100,
  todayProtein: 132,
  prCount7d: 1,
  ...overrides,
});

describe('buildWeeklyReview', () => {
  it('starts a new week when there are no workouts', () => {
    const insight = buildWeeklyReview(baseContext({
      workoutsThisWeek: 0,
      totalVolume: 0,
      totalSets: 0,
      lastWorkoutDaysAgo: 9,
      muscleSets: { Chest: 0, Back: 0, Legs: 0, Arms: 0, Core: 0, Shoulders: 0 },
    }));

    expect(insight.headline).toContain('Nowy tydzień');
    expect(insight.actions[0]).toMatch(/pierwszy trening/i);
    expect(insight.actions.length).toBeLessThanOrEqual(3);
    expect(insight.source).toBe('rules');
  });

  it('points to an undertrained muscle group', () => {
    const insight = buildWeeklyReview(baseContext({
      muscleSets: { Chest: 12, Back: 10, Legs: 2, Arms: 6, Core: 4, Shoulders: 6 },
      daysSinceMuscle: { Chest: 2, Back: 3, Legs: 8, Arms: 4, Core: 5, Shoulders: 3 },
    }));

    expect(insight.actions.some(action => /nogi/i.test(action))).toBe(true);
  });

  it('suggests closing the protein gap', () => {
    const insight = buildWeeklyReview(baseContext({
      todayProtein: 90,
      targetProtein: 150,
    }));

    expect(insight.actions.some(action => /białko/i.test(action))).toBe(true);
  });

  it('suggests a calorie adjustment when cutting stalls', () => {
    const insight = buildWeeklyReview(baseContext({
      goal: 'cut',
      weightChange7d: 0.1,
    }));

    expect(insight.actions.some(action => /kroków|kcal/i.test(action))).toBe(true);
  });

  it('limits the action list to three items and keeps a disclaimer', () => {
    const insight = buildWeeklyReview(baseContext({
      workoutsThisWeek: 1,
      totalSets: 8,
      muscleSets: { Chest: 6, Back: 0, Legs: 0, Arms: 2, Core: 0, Shoulders: 0 },
      todayProtein: 40,
      targetProtein: 150,
      goal: 'cut',
      weightChange7d: 0.2,
      prCount7d: 2,
    }));

    expect(insight.actions.length).toBeLessThanOrEqual(3);
    expect(insight.warning).toMatch(/porad[ąa]? medyczn/i);
  });

  it('returns English copy for the English locale', () => {
    const insight = buildWeeklyReview(baseContext({ locale: 'en' }));

    expect(insight.headline).toMatch(/week/i);
    expect(insight.summary).toMatch(/volume/i);
    expect(insight.warning).toMatch(/not medical advice/i);
  });
});
