import { describe, expect, it } from 'vitest';
import {
  DEFAULT_BMR_AGE,
  addMacros,
  calculateBMR,
  macroSuffix,
  parseMacros,
  roundMacros,
} from './nutrition';
import { calculateTargets } from './onboarding';

describe('calculateBMR', () => {
  it('uses the shared default age when age is omitted', () => {
    const expected = Math.round(10 * 80 + 6.25 * 180 - 5 * DEFAULT_BMR_AGE + 5);
    expect(calculateBMR(80, 180)).toBe(expected);
  });

  it('is identical to the target calculator BMR baseline', () => {
    // 80 kg, 180 cm, 30 years: 800 + 1125 - 150 + 5 = 1780
    expect(calculateBMR(80, 180)).toBe(1780);
    const targets = calculateTargets(80, 180, 'maintain', 4);
    expect(targets.targetCalories).toBe(Math.round((1780 * 1.55) / 10) * 10);
  });

  it('falls back to safe values for invalid input', () => {
    expect(calculateBMR(0, 0)).toBe(calculateBMR(70, 175));
  });
});

describe('meal macros', () => {
  it('parses the legacy suffix', () => {
    expect(parseMacros('Chicken rice |P:53.2g,C:80g,F:15.5g')).toEqual({
      protein: 53.2,
      carbs: 80,
      fat: 15.5,
    });
  });

  it('returns zeroes when no suffix exists', () => {
    expect(parseMacros('Apple')).toEqual({ protein: 0, carbs: 0, fat: 0 });
  });

  it('round-trips through macroSuffix', () => {
    const macros = { protein: 12, carbs: 34.5, fat: 6 };
    expect(parseMacros(`Meal ${macroSuffix(macros)}`)).toEqual(macros);
  });

  it('adds and rounds macro totals', () => {
    const total = addMacros({ protein: 1.14, carbs: 2.26, fat: 3.05 }, { protein: 2, carbs: 3, fat: 4 });
    expect(roundMacros(total)).toEqual({ protein: 3.1, carbs: 5.3, fat: 7.1 });
  });
});
