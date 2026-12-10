export type FoodTag =
  | 'meat'
  | 'fish'
  | 'egg'
  | 'dairy'
  | 'grain'
  | 'vegetable'
  | 'fruit'
  | 'nuts'
  | 'fat'
  | 'plant_protein'
  | 'supplement'
  | 'sweetener'
  | 'vegan'
  | 'vegetarian'
  | 'high_protein'
  | 'gluten';

export interface FoodItem {
  id: string;
  /** Nazwa używana w bazie i wysyłana do modelu. */
  name: string;
  nameEn: string;
  caloriesPer100g: number;
  protein: number;
  carbs: number;
  fat: number;
  /** Domyślna porcja, gdy użytkownik nie poda gramatury. */
  defaultGrams: number;
  /** Gramatura jednej sztuki (jajko, banan, kromka). */
  pieceGrams?: number;
  tags: FoodTag[];
  aliases: string[];
}

/**
 * Wspólny katalog żywności dla trackera kalorii, generatora posiłków i parsera
 * opisu. Wartości odżywcze podano na 100 g produktu.
 */
export const FOODS: FoodItem[] = [
  // Pieczywo i zboża
  {
    id: 'bread_rye', name: 'Chleb żytni', nameEn: 'Rye bread',
    caloriesPer100g: 259, protein: 6.5, carbs: 48, fat: 1.7,
    defaultGrams: 70, pieceGrams: 35, tags: ['grain', 'gluten', 'vegan', 'vegetarian'],
    aliases: ['chleb żytni', 'chleb zytni', 'rye bread'],
  },
  {
    id: 'bread_wholegrain', name: 'Chleb pełnoziarnisty', nameEn: 'Wholegrain bread',
    caloriesPer100g: 247, protein: 13, carbs: 41, fat: 3.4,
    defaultGrams: 70, pieceGrams: 35, tags: ['grain', 'gluten', 'vegan', 'vegetarian'],
    aliases: ['chleb pełnoziarnisty', 'chleb pelnoziarnisty', 'wholegrain bread', 'whole grain bread'],
  },
  {
    id: 'roll_wheat', name: 'Bułka pszenna', nameEn: 'Wheat roll',
    caloriesPer100g: 272, protein: 8, carbs: 55, fat: 1.5,
    defaultGrams: 60, pieceGrams: 60, tags: ['grain', 'gluten', 'vegan', 'vegetarian'],
    aliases: ['bułka pszenna', 'bulka pszenna', 'bułka', 'bulka', 'wheat roll'],
  },
  {
    id: 'rice_white', name: 'Ryż biały', nameEn: 'White rice',
    caloriesPer100g: 360, protein: 7, carbs: 80, fat: 0.6,
    defaultGrams: 70, tags: ['grain', 'vegan', 'vegetarian'],
    aliases: ['ryż biały', 'ryz bialy', 'ryż', 'ryz', 'white rice', 'rice'],
  },
  {
    id: 'rice_brown', name: 'Ryż brązowy', nameEn: 'Brown rice',
    caloriesPer100g: 350, protein: 7.5, carbs: 72, fat: 2.5,
    defaultGrams: 70, tags: ['grain', 'vegan', 'vegetarian'],
    aliases: ['ryż brązowy', 'ryz brazowy', 'brown rice'],
  },
  {
    id: 'pasta_wheat', name: 'Makaron pszenny', nameEn: 'Wheat pasta',
    caloriesPer100g: 355, protein: 12, carbs: 72, fat: 1.5,
    defaultGrams: 80, tags: ['grain', 'gluten', 'vegan', 'vegetarian'],
    aliases: ['makaron pszenny', 'makaron', 'pasta', 'wheat pasta'],
  },
  {
    id: 'buckwheat', name: 'Kasza gryczana', nameEn: 'Buckwheat',
    caloriesPer100g: 340, protein: 12.5, carbs: 69, fat: 2.7,
    defaultGrams: 70, tags: ['grain', 'vegan', 'vegetarian'],
    aliases: ['kasza gryczana', 'kasza', 'buckwheat'],
  },
  {
    id: 'oats', name: 'Owsianka (płatki)', nameEn: 'Oatmeal (flakes)',
    caloriesPer100g: 366, protein: 13.5, carbs: 62, fat: 7,
    defaultGrams: 60, tags: ['grain', 'vegan', 'vegetarian'],
    aliases: ['owsianka', 'płatki owsiane', 'platki owsiane', 'owies', 'oats', 'oatmeal'],
  },
  {
    id: 'quinoa', name: 'Quinoa gotowana', nameEn: 'Cooked quinoa',
    caloriesPer100g: 120, protein: 4.4, carbs: 21, fat: 1.9,
    defaultGrams: 150, tags: ['grain', 'vegan', 'vegetarian'],
    aliases: ['quinoa', 'komosa ryżowa', 'komosa ryzowa'],
  },

  // Mięso, ryby, jaja
  {
    id: 'chicken_breast', name: 'Pierś z kurczaka', nameEn: 'Chicken breast',
    caloriesPer100g: 165, protein: 31, carbs: 0, fat: 3.6,
    defaultGrams: 150, tags: ['meat', 'high_protein'],
    aliases: ['pierś z kurczaka', 'piers z kurczaka', 'pierś', 'kurczak', 'chicken breast', 'chicken'],
  },
  {
    id: 'turkey_breast', name: 'Pierś z indyka', nameEn: 'Turkey breast',
    caloriesPer100g: 135, protein: 30, carbs: 0, fat: 1.5,
    defaultGrams: 150, tags: ['meat', 'high_protein'],
    aliases: ['pierś z indyka', 'piers z indyka', 'indyk', 'turkey breast', 'turkey'],
  },
  {
    id: 'pork_loin', name: 'Schab wieprzowy', nameEn: 'Pork loin',
    caloriesPer100g: 174, protein: 24, carbs: 0, fat: 8.8,
    defaultGrams: 150, tags: ['meat', 'high_protein'],
    aliases: ['schab wieprzowy', 'schab', 'pork loin', 'pork'],
  },
  {
    id: 'turkey_mince', name: 'Mielone z indyka', nameEn: 'Ground turkey',
    caloriesPer100g: 146, protein: 19, carbs: 0, fat: 8,
    defaultGrams: 150, tags: ['meat', 'high_protein'],
    aliases: ['mielone z indyka', 'mielone', 'ground turkey', 'minced turkey'],
  },
  {
    id: 'beef_steak', name: 'Stek wołowy', nameEn: 'Beef steak',
    caloriesPer100g: 271, protein: 26, carbs: 0, fat: 19,
    defaultGrams: 150, tags: ['meat', 'high_protein'],
    aliases: ['stek wołowy', 'stek wolowy', 'wołowina', 'wolowina', 'beef steak', 'beef'],
  },
  {
    id: 'salmon', name: 'Łosoś świeży', nameEn: 'Fresh salmon',
    caloriesPer100g: 208, protein: 20, carbs: 0, fat: 13,
    defaultGrams: 150, tags: ['fish', 'high_protein'],
    aliases: ['łosoś świeży', 'losos swiezy', 'łosoś', 'losos', 'salmon'],
  },
  {
    id: 'tuna', name: 'Tuńczyk w sosie własnym', nameEn: 'Tuna in brine',
    caloriesPer100g: 116, protein: 26, carbs: 0, fat: 1,
    defaultGrams: 120, tags: ['fish', 'high_protein'],
    aliases: ['tuńczyk w sosie własnym', 'tunczyk w sosie wlasnym', 'tuńczyk', 'tunczyk', 'tuna'],
  },
  {
    id: 'shrimp', name: 'Krewetki', nameEn: 'Shrimp',
    caloriesPer100g: 99, protein: 24, carbs: 0.2, fat: 0.3,
    defaultGrams: 150, tags: ['fish', 'high_protein'],
    aliases: ['krewetki', 'krewetka', 'shrimp', 'prawns'],
  },
  {
    id: 'egg', name: 'Jajko (1 szt. ok. 50g)', nameEn: 'Egg (1 pc. approx. 50g)',
    caloriesPer100g: 143, protein: 12.5, carbs: 0.7, fat: 9.5,
    defaultGrams: 100, pieceGrams: 50, tags: ['egg', 'vegetarian', 'high_protein'],
    aliases: ['jajko', 'jajka', 'jajek', 'jaja', 'egg', 'eggs'],
  },

  // Nabiał i zamienniki
  {
    id: 'milk_2', name: 'Mleko 2%', nameEn: 'Milk 2%',
    caloriesPer100g: 50, protein: 3.4, carbs: 4.7, fat: 2,
    defaultGrams: 200, tags: ['dairy', 'vegetarian'],
    aliases: ['mleko 2%', 'mleko', 'milk'],
  },
  {
    id: 'oat_drink', name: 'Napój owsiany', nameEn: 'Oat drink',
    caloriesPer100g: 46, protein: 0.8, carbs: 6.7, fat: 1.5,
    defaultGrams: 200, tags: ['vegan', 'vegetarian'],
    aliases: ['napój owsiany', 'napoj owsiany', 'oat drink', 'oat milk'],
  },
  {
    id: 'curd_low', name: 'Twaróg chudy', nameEn: 'Low-fat curd cheese',
    caloriesPer100g: 99, protein: 19.8, carbs: 3.5, fat: 0.5,
    defaultGrams: 150, tags: ['dairy', 'vegetarian', 'high_protein'],
    aliases: ['twaróg chudy', 'twarog chudy', 'twaróg', 'twarog', 'curd cheese', 'cottage cheese'],
  },
  {
    id: 'curd_semi', name: 'Twaróg półtłusty', nameEn: 'Semi-fat curd cheese',
    caloriesPer100g: 133, protein: 18.7, carbs: 3.7, fat: 4.7,
    defaultGrams: 150, tags: ['dairy', 'vegetarian', 'high_protein'],
    aliases: ['twaróg półtłusty', 'twarog poltlusty', 'twaróg półtłusty'],
  },
  {
    id: 'skyr', name: 'Skyr naturalny', nameEn: 'Natural skyr',
    caloriesPer100g: 65, protein: 12, carbs: 4, fat: 0,
    defaultGrams: 200, tags: ['dairy', 'vegetarian', 'high_protein'],
    aliases: ['skyr', 'skyr naturalny'],
  },
  {
    id: 'greek_yogurt', name: 'Jogurt grecki', nameEn: 'Greek yogurt',
    caloriesPer100g: 115, protein: 9, carbs: 4, fat: 7.5,
    defaultGrams: 200, tags: ['dairy', 'vegetarian'],
    aliases: ['jogurt grecki', 'jogurt', 'greek yogurt', 'yogurt'],
  },
  {
    id: 'kefir', name: 'Kefir 2%', nameEn: 'Kefir 2%',
    caloriesPer100g: 51, protein: 3.3, carbs: 4, fat: 1.5,
    defaultGrams: 200, tags: ['dairy', 'vegetarian'],
    aliases: ['kefir 2%', 'kefir'],
  },
  {
    id: 'cheese_yellow', name: 'Ser żółty', nameEn: 'Yellow cheese',
    caloriesPer100g: 356, protein: 25, carbs: 2.2, fat: 27,
    defaultGrams: 40, pieceGrams: 20, tags: ['dairy', 'vegetarian'],
    aliases: ['ser żółty', 'ser zolty', 'żółty ser', 'zolty ser', 'cheese'],
  },
  {
    id: 'whey', name: 'Odżywka białkowa', nameEn: 'Whey protein powder',
    caloriesPer100g: 380, protein: 78, carbs: 8, fat: 6,
    defaultGrams: 30, tags: ['dairy', 'supplement', 'vegetarian', 'high_protein'],
    aliases: ['odżywka białkowa', 'odzywka bialkowa', 'odżywka', 'odzywka', 'whey', 'protein powder'],
  },
  {
    id: 'tofu', name: 'Tofu', nameEn: 'Tofu',
    caloriesPer100g: 144, protein: 15, carbs: 3, fat: 9,
    defaultGrams: 200, tags: ['plant_protein', 'vegan', 'vegetarian', 'high_protein'],
    aliases: ['tofu', 'ser tofu'],
  },

  // Warzywa
  {
    id: 'broccoli', name: 'Brokuły', nameEn: 'Broccoli',
    caloriesPer100g: 34, protein: 2.8, carbs: 7, fat: 0.4,
    defaultGrams: 200, tags: ['vegetable', 'vegan', 'vegetarian'],
    aliases: ['brokuły', 'brokuly', 'brokuł', 'brokul', 'broccoli'],
  },
  {
    id: 'tomato', name: 'Pomidor', nameEn: 'Tomato',
    caloriesPer100g: 18, protein: 0.9, carbs: 3.9, fat: 0.2,
    defaultGrams: 150, pieceGrams: 120, tags: ['vegetable', 'vegan', 'vegetarian'],
    aliases: ['pomidor', 'pomidory', 'tomato', 'tomatoes'],
  },
  {
    id: 'cucumber', name: 'Ogórek', nameEn: 'Cucumber',
    caloriesPer100g: 15, protein: 0.7, carbs: 3.6, fat: 0.1,
    defaultGrams: 150, pieceGrams: 120, tags: ['vegetable', 'vegan', 'vegetarian'],
    aliases: ['ogórek', 'ogorek', 'ogórki', 'ogorki', 'cucumber'],
  },
  {
    id: 'spinach', name: 'Szpinak', nameEn: 'Spinach',
    caloriesPer100g: 23, protein: 2.9, carbs: 3.6, fat: 0.4,
    defaultGrams: 150, tags: ['vegetable', 'vegan', 'vegetarian'],
    aliases: ['szpinak', 'spinach'],
  },
  {
    id: 'bell_pepper', name: 'Papryka', nameEn: 'Bell pepper',
    caloriesPer100g: 31, protein: 1, carbs: 6, fat: 0.3,
    defaultGrams: 150, pieceGrams: 150, tags: ['vegetable', 'vegan', 'vegetarian'],
    aliases: ['papryka', 'paprykę', 'papryke', 'bell pepper', 'pepper'],
  },
  {
    id: 'carrot', name: 'Marchew', nameEn: 'Carrot',
    caloriesPer100g: 41, protein: 0.9, carbs: 9.6, fat: 0.2,
    defaultGrams: 100, pieceGrams: 80, tags: ['vegetable', 'vegan', 'vegetarian'],
    aliases: ['marchew', 'marchewka', 'carrot'],
  },

  // Owoce
  {
    id: 'apple', name: 'Jabłko', nameEn: 'Apple',
    caloriesPer100g: 52, protein: 0.3, carbs: 14, fat: 0.2,
    defaultGrams: 150, pieceGrams: 150, tags: ['fruit', 'vegan', 'vegetarian'],
    aliases: ['jabłko', 'jablko', 'jabłka', 'jablka', 'apple'],
  },
  {
    id: 'banana', name: 'Banan', nameEn: 'Banana',
    caloriesPer100g: 89, protein: 1.1, carbs: 23, fat: 0.3,
    defaultGrams: 120, pieceGrams: 120, tags: ['fruit', 'vegan', 'vegetarian'],
    aliases: ['banan', 'banany', 'banana'],
  },
  {
    id: 'strawberries', name: 'Truskawki', nameEn: 'Strawberries',
    caloriesPer100g: 32, protein: 0.7, carbs: 7.7, fat: 0.3,
    defaultGrams: 150, tags: ['fruit', 'vegan', 'vegetarian'],
    aliases: ['truskawki', 'truskawka', 'strawberries', 'strawberry'],
  },
  {
    id: 'blueberries', name: 'Borówki', nameEn: 'Blueberries',
    caloriesPer100g: 57, protein: 0.7, carbs: 14, fat: 0.3,
    defaultGrams: 100, tags: ['fruit', 'vegan', 'vegetarian'],
    aliases: ['borówki', 'borowki', 'borówka', 'blueberries', 'blueberry'],
  },
  {
    id: 'orange', name: 'Pomarańcza', nameEn: 'Orange',
    caloriesPer100g: 47, protein: 0.9, carbs: 12, fat: 0.1,
    defaultGrams: 150, pieceGrams: 150, tags: ['fruit', 'vegan', 'vegetarian'],
    aliases: ['pomarańcza', 'pomarancza', 'orange'],
  },
  {
    id: 'avocado', name: 'Awokado', nameEn: 'Avocado',
    caloriesPer100g: 160, protein: 2, carbs: 9, fat: 15,
    defaultGrams: 100, pieceGrams: 150, tags: ['fruit', 'fat', 'vegan', 'vegetarian'],
    aliases: ['awokado', 'avocado'],
  },

  // Ziemniaki i strączki
  {
    id: 'potatoes', name: 'Ziemniaki (gotowane)', nameEn: 'Potatoes (boiled)',
    caloriesPer100g: 87, protein: 1.9, carbs: 20, fat: 0.1,
    defaultGrams: 200, tags: ['vegetable', 'vegan', 'vegetarian'],
    aliases: ['ziemniaki', 'ziemniak', 'potatoes', 'potato'],
  },
  {
    id: 'sweet_potato', name: 'Batat', nameEn: 'Sweet potato',
    caloriesPer100g: 86, protein: 1.6, carbs: 20, fat: 0.1,
    defaultGrams: 200, pieceGrams: 200, tags: ['vegetable', 'vegan', 'vegetarian'],
    aliases: ['batat', 'bataty', 'sweet potato'],
  },
  {
    id: 'lentils', name: 'Soczewica gotowana', nameEn: 'Cooked lentils',
    caloriesPer100g: 116, protein: 9, carbs: 20, fat: 0.4,
    defaultGrams: 200, tags: ['plant_protein', 'vegan', 'vegetarian'],
    aliases: ['soczewica', 'soczewica gotowana', 'lentils'],
  },
  {
    id: 'chickpeas', name: 'Ciecierzyca gotowana', nameEn: 'Cooked chickpeas',
    caloriesPer100g: 164, protein: 8.9, carbs: 27, fat: 2.6,
    defaultGrams: 150, tags: ['plant_protein', 'vegan', 'vegetarian'],
    aliases: ['ciecierzyca', 'ciecierzyca gotowana', 'chickpeas'],
  },
  {
    id: 'kidney_beans', name: 'Fasola czerwona gotowana', nameEn: 'Cooked kidney beans',
    caloriesPer100g: 127, protein: 8.7, carbs: 22.8, fat: 0.5,
    defaultGrams: 150, tags: ['plant_protein', 'vegan', 'vegetarian'],
    aliases: ['fasola czerwona', 'fasola', 'kidney beans', 'beans'],
  },

  // Tłuszcze, orzechy, dodatki
  {
    id: 'olive_oil', name: 'Oliwa z oliwek', nameEn: 'Olive oil',
    caloriesPer100g: 884, protein: 0, carbs: 0, fat: 100,
    defaultGrams: 10, tags: ['fat', 'vegan', 'vegetarian'],
    aliases: ['oliwa z oliwek', 'oliwa', 'olive oil'],
  },
  {
    id: 'butter', name: 'Masło', nameEn: 'Butter',
    caloriesPer100g: 717, protein: 0.8, carbs: 0.7, fat: 81,
    defaultGrams: 10, tags: ['fat', 'dairy', 'vegetarian'],
    aliases: ['masło', 'maslo', 'butter'],
  },
  {
    id: 'peanut_butter', name: 'Masło orzechowe', nameEn: 'Peanut butter',
    caloriesPer100g: 588, protein: 25, carbs: 20, fat: 50,
    defaultGrams: 20, tags: ['fat', 'vegan', 'vegetarian'],
    aliases: ['masło orzechowe', 'maslo orzechowe', 'peanut butter'],
  },
  {
    id: 'walnuts', name: 'Orzechy włoskie', nameEn: 'Walnuts',
    caloriesPer100g: 654, protein: 15, carbs: 14, fat: 65,
    defaultGrams: 30, tags: ['nuts', 'fat', 'vegan', 'vegetarian'],
    aliases: ['orzechy włoskie', 'orzechy wloskie', 'orzechy', 'walnuts'],
  },
  {
    id: 'almonds', name: 'Migdały', nameEn: 'Almonds',
    caloriesPer100g: 579, protein: 21, carbs: 22, fat: 49,
    defaultGrams: 30, tags: ['nuts', 'fat', 'vegan', 'vegetarian'],
    aliases: ['migdały', 'migdaly', 'almonds'],
  },
  {
    id: 'cashews', name: 'Orzechy nerkowca', nameEn: 'Cashews',
    caloriesPer100g: 553, protein: 18, carbs: 30, fat: 44,
    defaultGrams: 30, tags: ['nuts', 'fat', 'vegan', 'vegetarian'],
    aliases: ['orzechy nerkowca', 'nerkowce', 'cashews'],
  },
  {
    id: 'flaxseed', name: 'Siemię lniane', nameEn: 'Flaxseed',
    caloriesPer100g: 534, protein: 18, carbs: 29, fat: 42,
    defaultGrams: 15, tags: ['nuts', 'fat', 'vegan', 'vegetarian'],
    aliases: ['siemię lniane', 'siemie lniane', 'flaxseed', 'flax'],
  },
  {
    id: 'honey', name: 'Miód', nameEn: 'Honey',
    caloriesPer100g: 304, protein: 0.3, carbs: 82, fat: 0,
    defaultGrams: 15, tags: ['sweetener', 'vegetarian'],
    aliases: ['miód', 'miod', 'honey'],
  },
];

const BY_ID = new Map(FOODS.map(food => [food.id, food]));
const BY_NAME = new Map(FOODS.map(food => [food.name.toLowerCase(), food]));
const BY_ID_ALIASES = new Map(FOODS.map(food => [food.id, new Set(food.aliases.map(alias => alias.toLowerCase()))]));

export const getFood = (id: string): FoodItem | undefined => BY_ID.get(id);

export const getFoodByName = (name: string): FoodItem | undefined =>
  BY_NAME.get(name.trim().toLowerCase());

export const getFoodAliases = (food: FoodItem): string[] =>
  Array.from(BY_ID_ALIASES.get(food.id) ?? new Set([food.name.toLowerCase()]));

/** Lokalna nazwa produktu zgodnie z językiem interfejsu. */
export const foodName = (food: FoodItem, locale: 'pl' | 'en'): string =>
  locale === 'en' ? food.nameEn : food.name;

export const macrosForPortion = (
  food: FoodItem,
  grams: number
): { calories: number; protein: number; carbs: number; fat: number } => {
  const factor = Math.max(0, grams) / 100;
  return {
    calories: food.caloriesPer100g * factor,
    protein: food.protein * factor,
    carbs: food.carbs * factor,
    fat: food.fat * factor,
  };
};
