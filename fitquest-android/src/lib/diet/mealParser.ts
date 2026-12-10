import { FOODS, foodName, macrosForPortion, type FoodItem } from '../nutrition/foods';
import type { MealEstimate, MealItem } from './types';

interface AliasEntry {
  alias: string;
  food: FoodItem;
}

const ALIASES: AliasEntry[] = FOODS
  .flatMap(food => food.aliases.map(alias => ({ alias: alias.toLowerCase(), food })))
  .sort((a, b) => b.alias.length - a.alias.length);

const UNIT_PATTERN = '(kg|g|gram(?:y|ów|ow)?|ml|l|szt(?:uki|uk|y)?|kromk(?:a|i|ę|e)?|łyżk(?:a|i|ę|e)?|lyzk(?:a|i|e)?|szklank(?:a|i|ę|e)?|garś(?:ć|ci)?|garsc)';

const QUANTITY_BEFORE = new RegExp(`(\\d+(?:[.,]\\d+)?)\\s*${UNIT_PATTERN}?\\s*$`, 'i');
const QUANTITY_AFTER = new RegExp(`^\\s*(?:\\()?\\s*(\\d+(?:[.,]\\d+)?)\\s*${UNIT_PATTERN}?`, 'i');

const normalize = (value: string): string => value
  .toLowerCase()
  .replace(/\s+/g, ' ')
  .trim();

const number = (value: string): number => Number.parseFloat(value.replace(',', '.'));

const gramsFor = (food: FoodItem, amount: number, rawUnit: string | undefined): number => {
  const unit = (rawUnit ?? '').toLowerCase();
  if (!unit) {
    if (food.pieceGrams && amount > 0 && amount <= 6) return amount * food.pieceGrams;
    return amount;
  }
  if (unit.startsWith('kg')) return amount * 1000;
  if (unit === 'l') return amount * 1000;
  if (unit.startsWith('ml') || unit.startsWith('g') || unit.startsWith('gram')) return amount;
  if (unit.startsWith('szt')) return amount * (food.pieceGrams ?? food.defaultGrams);
  if (unit.startsWith('kromk')) return amount * (food.pieceGrams ?? 35);
  if (unit.startsWith('łyżk') || unit.startsWith('lyzk')) return amount * 15;
  if (unit.startsWith('szklank')) return amount * 240;
  if (unit.startsWith('gar')) return amount * 30;
  return amount;
};

const overlaps = (ranges: { start: number; end: number }[], start: number, end: number): boolean =>
  ranges.some(range => start < range.end && end > range.start);

const findQuantity = (
  text: string,
  start: number,
  end: number,
  food: FoodItem
): { grams: number; start: number; end: number } => {
  const before = text.slice(Math.max(0, start - 24), start);
  const after = text.slice(end, Math.min(text.length, end + 16));
  const beforeMatch = before.match(QUANTITY_BEFORE);
  if (beforeMatch) {
    const amount = number(beforeMatch[1]);
    if (Number.isFinite(amount) && amount > 0) {
      return {
        grams: gramsFor(food, amount, beforeMatch[2]),
        start: start - beforeMatch[0].length,
        end,
      };
    }
  }
  const afterMatch = after.match(QUANTITY_AFTER);
  if (afterMatch) {
    const amount = number(afterMatch[1]);
    if (Number.isFinite(amount) && amount > 0) {
      return {
        grams: gramsFor(food, amount, afterMatch[2]),
        start,
        end: end + afterMatch[0].length,
      };
    }
  }
  return { grams: food.defaultGrams, start, end };
};

/**
 * Szacuje kalorie i makro z opisu w naturalnym języku, korzystając wyłącznie
 * z lokalnego katalogu. Dopasowuje polskie i angielskie nazwy oraz jednostki
 * (g, kg, ml, szt., kromka, łyżka, szklanka, garść).
 */
export const estimateMealFromText = (
  text: string,
  locale: 'pl' | 'en'
): MealEstimate | null => {
  const source = normalize(text);
  if (!source) return null;

  const used: { start: number; end: number }[] = [];
  const found = new Map<string, { food: FoodItem; grams: number }>();
  const matchedAliases: string[] = [];

  for (const entry of ALIASES) {
    let from = 0;
    while (from < source.length) {
      const index = source.indexOf(entry.alias, from);
      if (index === -1) break;
      const end = index + entry.alias.length;
      from = end;
      if (overlaps(used, index, end)) continue;

      const quantity = findQuantity(source, index, end, entry.food);
      used.push({ start: quantity.start, end: quantity.end });
      matchedAliases.push(entry.alias);

      const existing = found.get(entry.food.id);
      found.set(entry.food.id, {
        food: entry.food,
        grams: (existing?.grams ?? 0) + Math.max(1, quantity.grams),
      });
    }
  }

  if (found.size === 0) return null;

  const items: MealItem[] = [];
  let calories = 0;
  let protein = 0;
  let carbs = 0;
  let fat = 0;

  for (const { food, grams } of found.values()) {
    const roundedGrams = Math.max(1, Math.round(grams));
    const macros = macrosForPortion(food, roundedGrams);
    items.push({
      foodId: food.id,
      name: foodName(food, locale),
      grams: roundedGrams,
      calories: Math.round(macros.calories * 10) / 10,
      protein: Math.round(macros.protein * 10) / 10,
      carbs: Math.round(macros.carbs * 10) / 10,
      fat: Math.round(macros.fat * 10) / 10,
    });
    calories += macros.calories;
    protein += macros.protein;
    carbs += macros.carbs;
    fat += macros.fat;
  }

  const unmatched = source
    .split(/[,;]|\boraz\b|\bi\b|\bwith\b|\band\b/)
    .map(part => part.trim())
    .filter(part => part.length > 2)
    .filter(part => !matchedAliases.some(alias => part.includes(alias)))
    .slice(0, 3);

  const name = items
    .map(item => `${item.name} ${item.grams} g`)
    .join(', ');

  return {
    name,
    items,
    calories: Math.round(calories),
    protein: Math.round(protein * 10) / 10,
    carbs: Math.round(carbs * 10) / 10,
    fat: Math.round(fat * 10) / 10,
    unmatched,
  };
};
