import { describe, expect, it } from 'vitest';
import { EXERCISE_DB } from '../exercises';
import { buildLocalPlan, buildPlanRequestContext, exercisesForMuscles } from './planGenerator';
import type { CoachContext } from '../coach/types';

const context: CoachContext = {
  version: 1,
  locale: 'pl',
  weekKey: '2026-W50',
  goal: 'mass',
  level: 'intermediate',
  equipment: 'full_gym',
  daysPerWeek: 3,
  targetCalories: 2800,
  targetProtein: 160,
  weightKg: 78,
  heightCm: 180,
  bmi: 24.1,
  streak: 4,
  workoutsThisWeek: 2,
  totalVolume: 12000,
  totalSets: 42,
  muscleSets: { Chest: 9, Back: 12, Legs: 0, Arms: 6, Core: 0, Shoulders: 6 },
  daysSinceMuscle: { Chest: 2, Back: 1, Legs: 9, Arms: 3, Core: 9, Shoulders: 4 },
  lastWorkoutDaysAgo: 1,
  weightChange7d: 0.2,
  todayCalories: 1600,
  todayProtein: 110,
  prCount7d: 1,
};

describe('buildLocalPlan', () => {
  it('returns a balanced plan for the selected muscles', () => {
    const plan = buildLocalPlan({
      muscles: ['Chest', 'Back'],
      goal: 'mass',
      level: 'intermediate',
      equipment: 'full_gym',
      locale: 'pl',
    });

    expect(plan).not.toBeNull();
    expect(plan?.source).toBe('local');
    expect(plan?.focus).toEqual(['Chest', 'Back']);
    expect(plan?.exercises.length).toBeGreaterThanOrEqual(2);
    expect(plan?.exercises.length).toBeLessThanOrEqual(6);
    expect(new Set(plan?.exercises.map(exercise => exercise.name)).size).toBe(plan?.exercises.length);
    expect(plan?.exercises.every(exercise => ['Chest', 'Back'].includes(exercise.muscle))).toBe(true);
    expect(plan?.exercises.every(exercise => exercise.sets >= 3 && exercise.sets <= 4)).toBe(true);
  });

  it('never uses equipment above the user level', () => {
    const plan = buildLocalPlan({
      muscles: ['Chest', 'Back', 'Legs', 'Arms', 'Shoulders', 'Core'],
      goal: 'cut',
      level: 'beginner',
      equipment: 'none',
      locale: 'en',
    });

    expect(plan).not.toBeNull();
    const byName = new Map(EXERCISE_DB.map(exercise => [exercise.name, exercise]));
    expect(plan?.exercises.every(exercise => byName.get(exercise.name)?.equipment === 'none')).toBe(true);
    expect(plan?.summary).toContain('Today');
  });

  it('still builds a short plan for one bodyweight muscle group', () => {
    const plan = buildLocalPlan({
      muscles: ['Chest'],
      goal: 'maintain',
      level: 'beginner',
      equipment: 'none',
      locale: 'pl',
    });

    expect(plan?.exercises.length).toBeGreaterThanOrEqual(2);
    expect(plan?.exercises.every(exercise => exercise.muscle === 'Chest')).toBe(true);
  });

  it('varies the exercise order between variants', () => {
    const first = buildLocalPlan({
      muscles: ['Chest'],
      goal: 'mass',
      level: 'advanced',
      equipment: 'full_gym',
      locale: 'pl',
      variant: 0,
    });
    const second = buildLocalPlan({
      muscles: ['Chest'],
      goal: 'mass',
      level: 'advanced',
      equipment: 'full_gym',
      locale: 'pl',
      variant: 1,
    });

    expect(first?.exercises.map(exercise => exercise.name))
      .not.toEqual(second?.exercises.map(exercise => exercise.name));
  });

  it('returns null when no muscles are selected', () => {
    expect(buildLocalPlan({
      muscles: [],
      goal: 'mass',
      level: 'beginner',
      equipment: 'full_gym',
      locale: 'pl',
    })).toBeNull();
  });
});

describe('exercisesForMuscles', () => {
  it('filters by muscle and equipment', () => {
    const names = exercisesForMuscles(['Legs'], 'dumbbells').map(exercise => exercise.name);
    expect(names).toContain('Przysiad z masą ciała');
    expect(names).toContain('Przysiad bułgarski');
    expect(names).not.toContain('Przysiad ze sztangą');
  });
});

describe('buildPlanRequestContext', () => {
  it('keeps only aggregated plan data', () => {
    const request = buildPlanRequestContext(context, ['Chest', 'Back']);
    expect(request).toEqual({
      version: 1,
      locale: 'pl',
      muscles: ['Chest', 'Back'],
      goal: 'mass',
      level: 'intermediate',
      equipment: 'full_gym',
      daysPerWeek: 3,
      muscleSets: context.muscleSets,
      daysSinceMuscle: context.daysSinceMuscle,
    });
    expect(JSON.stringify(request)).not.toContain('Mefju');
  });
});
