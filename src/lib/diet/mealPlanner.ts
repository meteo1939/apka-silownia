import { foodName, getFood, macrosForPortion, type FoodItem } from '../nutrition/foods';
import type {
  DietPreference,
  MealItem,
  MealSlot,
  MealSuggestion,
  RemainingDiet,
} from './types';

interface TemplateItem {
  foodId: string;
  grams: number;
}

interface MealTemplate {
  id: string;
  slot: MealSlot;
  title: { pl: string; en: string };
  description: { pl: string; en: string };
  items: TemplateItem[];
}

const TEMPLATES: MealTemplate[] = [
  {
    id: 'oats_protein',
    slot: 'breakfast',
    title: { pl: 'Owsianka proteinowa', en: 'Protein oatmeal' },
    description: {
      pl: 'Płatki owsiane na mleku z odżywką i bananem. Szybkie śniadanie po treningu.',
      en: 'Oats with milk, whey and banana. A quick post-workout breakfast.',
    },
    items: [
      { foodId: 'oats', grams: 60 },
      { foodId: 'milk_2', grams: 200 },
      { foodId: 'whey', grams: 25 },
      { foodId: 'banana', grams: 100 },
    ],
  },
  {
    id: 'eggs_toast',
    slot: 'breakfast',
    title: { pl: 'Jajecznica z pieczywem', en: 'Scrambled eggs on toast' },
    description: {
      pl: 'Jajka, pełnoziarniste pieczywo i pomidor. Prosty start dnia.',
      en: 'Eggs, wholegrain bread and tomato. A simple start to the day.',
    },
    items: [
      { foodId: 'egg', grams: 100 },
      { foodId: 'bread_wholegrain', grams: 70 },
      { foodId: 'tomato', grams: 100 },
      { foodId: 'olive_oil', grams: 5 },
    ],
  },
  {
    id: 'skyr_berries',
    slot: 'breakfast',
    title: { pl: 'Skyr z borówkami', en: 'Skyr with blueberries' },
    description: {
      pl: 'Wysokobiałkowy skyr z owocami, migdałami i odrobiną miodu.',
      en: 'High-protein skyr with fruit, almonds and a little honey.',
    },
    items: [
      { foodId: 'skyr', grams: 200 },
      { foodId: 'blueberries', grams: 100 },
      { foodId: 'almonds', grams: 20 },
      { foodId: 'honey', grams: 10 },
    ],
  },
  {
    id: 'vegan_oats',
    slot: 'breakfast',
    title: { pl: 'Owsianka wegańska', en: 'Vegan oatmeal' },
    description: {
      pl: 'Płatki na napoju owsianym z masłem orzechowym i bananem.',
      en: 'Oats with oat drink, peanut butter and banana.',
    },
    items: [
      { foodId: 'oats', grams: 60 },
      { foodId: 'oat_drink', grams: 250 },
      { foodId: 'peanut_butter', grams: 20 },
      { foodId: 'banana', grams: 100 },
    ],
  },
  {
    id: 'chicken_rice',
    slot: 'lunch',
    title: { pl: 'Kurczak z ryżem i brokułami', en: 'Chicken with rice and broccoli' },
    description: {
      pl: 'Klasyczny obiad: pierś z kurczaka, ryż i duża porcja warzyw.',
      en: 'Classic lunch: chicken breast, rice and a big portion of vegetables.',
    },
    items: [
      { foodId: 'chicken_breast', grams: 180 },
      { foodId: 'rice_white', grams: 70 },
      { foodId: 'broccoli', grams: 200 },
      { foodId: 'olive_oil', grams: 8 },
    ],
  },
  {
    id: 'salmon_potato',
    slot: 'dinner',
    title: { pl: 'Łosoś z ziemniakami', en: 'Salmon with potatoes' },
    description: {
      pl: 'Pieczony łosoś, ziemniaki i szpinak. Dobry zestaw kwasów omega-3.',
      en: 'Baked salmon, potatoes and spinach. A good source of omega-3.',
    },
    items: [
      { foodId: 'salmon', grams: 150 },
      { foodId: 'potatoes', grams: 250 },
      { foodId: 'spinach', grams: 150 },
      { foodId: 'olive_oil', grams: 5 },
    ],
  },
  {
    id: 'beef_buckwheat',
    slot: 'dinner',
    title: { pl: 'Wołowina z kaszą gryczaną', en: 'Beef with buckwheat' },
    description: {
      pl: 'Stek wołowy, kasza i papryka. Treningowa porcja białka i węglowodanów.',
      en: 'Beef steak, buckwheat and pepper. A training portion of protein and carbs.',
    },
    items: [
      { foodId: 'beef_steak', grams: 150 },
      { foodId: 'buckwheat', grams: 70 },
      { foodId: 'bell_pepper', grams: 150 },
      { foodId: 'olive_oil', grams: 5 },
    ],
  },
  {
    id: 'tofu_quinoa',
    slot: 'dinner',
    title: { pl: 'Tofu z quinoa', en: 'Tofu with quinoa' },
    description: {
      pl: 'Wegańskie źródło białka: tofu, quinoa i brokuły.',
      en: 'Plant-based protein: tofu, quinoa and broccoli.',
    },
    items: [
      { foodId: 'tofu', grams: 200 },
      { foodId: 'quinoa', grams: 150 },
      { foodId: 'broccoli', grams: 200 },
      { foodId: 'olive_oil', grams: 8 },
    ],
  },
  {
    id: 'lentils_rice',
    slot: 'lunch',
    title: { pl: 'Soczewica z ryżem', en: 'Lentils with rice' },
    description: {
      pl: 'Sycący wegański obiad z soczewicy, ryżu i pomidorów.',
      en: 'A filling vegan lunch with lentils, rice and tomatoes.',
    },
    items: [
      { foodId: 'lentils', grams: 250 },
      { foodId: 'rice_white', grams: 60 },
      { foodId: 'tomato', grams: 150 },
      { foodId: 'olive_oil', grams: 8 },
    ],
  },
  {
    id: 'curd_bread',
    slot: 'lunch',
    title: { pl: 'Twaróg z pieczywem', en: 'Curd cheese on bread' },
    description: {
      pl: 'Chudy twaróg, pełnoziarniste pieczywo i ogórek. Lekki, wysoki białko.',
      en: 'Low-fat curd, wholegrain bread and cucumber. Light and high in protein.',
    },
    items: [
      { foodId: 'curd_low', grams: 200 },
      { foodId: 'bread_wholegrain', grams: 70 },
      { foodId: 'cucumber', grams: 120 },
      { foodId: 'olive_oil', grams: 5 },
    ],
  },
  {
    id: 'tuna_toast',
    slot: 'lunch',
    title: { pl: 'Tuńczyk na pieczywie', en: 'Tuna on toast' },
    description: {
      pl: 'Tuńczyk w sosie własnym, pełnoziarniste pieczywo i pomidor.',
      en: 'Tuna in brine, wholegrain bread and tomato.',
    },
    items: [
      { foodId: 'tuna', grams: 150 },
      { foodId: 'bread_wholegrain', grams: 70 },
      { foodId: 'tomato', grams: 100 },
    ],
  },
  {
    id: 'chicken_lowcarb',
    slot: 'dinner',
    title: { pl: 'Kurczak z awokado', en: 'Chicken with avocado' },
    description: {
      pl: 'Niskowęglowodanowy obiad: kurczak, brokuły i awokado.',
      en: 'Low-carb dinner: chicken, broccoli and avocado.',
    },
    items: [
      { foodId: 'chicken_breast', grams: 200 },
      { foodId: 'broccoli', grams: 250 },
      { foodId: 'avocado', grams: 80 },
      { foodId: 'olive_oil', grams: 8 },
    ],
  },
  {
    id: 'shrimp_quinoa',
    slot: 'dinner',
    title: { pl: 'Krewetki z quinoa', en: 'Shrimp with quinoa' },
    description: {
      pl: 'Lekki obiad bogaty w białko: krewetki, quinoa i szpinak.',
      en: 'A light, protein-rich dinner: shrimp, quinoa and spinach.',
    },
    items: [
      { foodId: 'shrimp', grams: 150 },
      { foodId: 'quinoa', grams: 150 },
      { foodId: 'spinach', grams: 100 },
      { foodId: 'olive_oil', grams: 5 },
    ],
  },
  {
    id: 'yogurt_almonds',
    slot: 'snack',
    title: { pl: 'Jogurt z migdałami', en: 'Yogurt with almonds' },
    description: {
      pl: 'Przekąska bogata w białko i zdrowe tłuszcze.',
      en: 'A snack rich in protein and healthy fats.',
    },
    items: [
      { foodId: 'greek_yogurt', grams: 200 },
      { foodId: 'almonds', grams: 20 },
      { foodId: 'apple', grams: 150 },
    ],
  },
  {
    id: 'turkey_sandwich',
    slot: 'snack',
    title: { pl: 'Kanapka z indykiem', en: 'Turkey sandwich' },
    description: {
      pl: 'Szybka kanapka z indykiem i ogórkiem.',
      en: 'A quick sandwich with turkey and cucumber.',
    },
    items: [
      { foodId: 'bread_wholegrain', grams: 70 },
      { foodId: 'turkey_breast', grams: 100 },
      { foodId: 'cucumber', grams: 80 },
    ],
  },
  {
    id: 'protein_shake',
    slot: 'snack',
    title: { pl: 'Koktajl proteinowy', en: 'Protein shake' },
    description: {
      pl: 'Mleko, odżywka i banan. Najszybszy sposób na brakujące białko.',
      en: 'Milk, whey and banana. The fastest way to close a protein gap.',
    },
    items: [
      { foodId: 'milk_2', grams: 250 },
      { foodId: 'whey', grams: 30 },
      { foodId: 'banana', grams: 100 },
    ],
  },
  {
    id: 'chickpea_salad',
    slot: 'snack',
    title: { pl: 'Sałatka z ciecierzycy', en: 'Chickpea salad' },
    description: {
      pl: 'Wegańska przekąska z ciecierzycy, pomidora i ogórka.',
      en: 'A vegan snack with chickpeas, tomato and cucumber.',
    },
    items: [
      { foodId: 'chickpeas', grams: 200 },
      { foodId: 'tomato', grams: 150 },
      { foodId: 'cucumber', grams: 100 },
      { foodId: 'olive_oil', grams: 8 },
    ],
  },
];

const round1 = (value: number): number => Math.round(value * 10) / 10;

const preferenceAllows = (food: FoodItem, preference: DietPreference): boolean => {
  if (preference === 'vegan') return food.tags.includes('vegan');
  if (preference === 'vegetarian') {
    return food.tags.includes('vegetarian') || food.tags.includes('vegan');
  }
  if (preference === 'low_carb') {
    return !food.tags.includes('grain') && !food.tags.includes('sweetener');
  }
  return true;
};

const slotForHour = (hour: number): MealSlot => {
  if (hour < 11) return 'breakfast';
  if (hour < 16) return 'lunch';
  if (hour < 22) return 'dinner';
  return 'snack';
};

const templateFoods = (template: MealTemplate): FoodItem[] =>
  template.items
    .map(item => getFood(item.foodId))
    .filter((food): food is FoodItem => Boolean(food));

const templateAllowed = (template: MealTemplate, preference: DietPreference): boolean => {
  const foods = templateFoods(template);
  return foods.length === template.items.length
    && foods.every(food => preferenceAllows(food, preference));
};

const templateBase = (template: MealTemplate) => {
  let calories = 0;
  let protein = 0;
  for (const item of template.items) {
    const food = getFood(item.foodId);
    if (!food) continue;
    const macros = macrosForPortion(food, item.grams);
    calories += macros.calories;
    protein += macros.protein;
  }
  return { calories, protein };
};

const templateScore = (
  template: MealTemplate,
  slot: MealSlot,
  preference: DietPreference
): number => {
  const base = templateBase(template);
  const density = base.calories > 0 ? base.protein / base.calories : 0;
  let score = template.slot === slot ? 100 : 0;
  if (preference === 'high_protein') score += density * 1000;
  if (preference === 'low_carb') score += density * 400;
  return score;
};

const scaleTemplate = (
  template: MealTemplate,
  targetCalories: number,
  locale: 'pl' | 'en',
  variant: number
): MealSuggestion => {
  const base = templateBase(template);
  const rawFactor = base.calories > 0 ? targetCalories / base.calories : 1;
  const factor = Math.min(1.7, Math.max(0.55, rawFactor));

  const items: MealItem[] = [];
  let calories = 0;
  let protein = 0;
  let carbs = 0;
  let fat = 0;

  for (const item of template.items) {
    const food = getFood(item.foodId);
    if (!food) continue;
    const grams = Math.max(5, Math.round((item.grams * factor) / 5) * 5);
    const macros = macrosForPortion(food, grams);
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

  return {
    id: `local-${template.id}-${variant}`,
    title: template.title[locale],
    description: template.description[locale],
    slot: template.slot,
    items,
    calories: Math.round(calories),
    protein: round1(protein),
    carbs: round1(carbs),
    fat: round1(fat),
    source: 'local',
  };
};

export interface LocalMealPlanInput {
  remaining: RemainingDiet;
  preference: DietPreference;
  locale: 'pl' | 'en';
  variant?: number;
  now?: Date;
}

export const buildLocalMealSuggestions = (
  input: LocalMealPlanInput
): MealSuggestion[] => {
  const now = input.now ?? new Date();
  const slot = slotForHour(now.getHours());
  const variant = Math.max(0, Math.floor(input.variant ?? 0));
  const remainingCalories = Math.max(0, input.remaining.calories);

  const share = input.remaining.calories > 1200 ? 0.3 : 0.9;
  let targetCalories = remainingCalories * share;
  targetCalories = Math.min(800, Math.max(180, targetCalories));
  if (remainingCalories > 0 && remainingCalories < 180) {
    targetCalories = Math.max(120, remainingCalories);
  }

  const candidates = TEMPLATES
    .filter(template => templateAllowed(template, input.preference))
    .map((template, index) => ({
      template,
      index,
      score: templateScore(template, slot, input.preference),
    }))
    .sort((a, b) => (b.score - a.score) || (a.index - b.index));

  if (candidates.length === 0) return [];

  const rotated = [
    ...candidates.slice(variant % candidates.length),
    ...candidates.slice(0, variant % candidates.length),
  ];

  const picked: MealSuggestion[] = [];
  const seen = new Set<string>();
  for (const candidate of rotated) {
    if (seen.has(candidate.template.id)) continue;
    seen.add(candidate.template.id);
    picked.push(scaleTemplate(candidate.template, targetCalories, input.locale, variant));
    if (picked.length >= 2) break;
  }

  return picked;
};

export const listMealTemplates = (): { id: string; slot: MealSlot; title: MealTemplate['title'] }[] =>
  TEMPLATES.map(template => ({ id: template.id, slot: template.slot, title: template.title }));
