import { create } from 'zustand';
import { supabase } from '../lib/supabaseClient';
import { calculateBMR, parseMacros, type Macros } from '../lib/nutrition';
import { calculateTargets, recommendPlanId } from '../lib/onboarding';
import {
  DEFAULT_DASHBOARD_LAYOUT,
  normalizeDashboardLayout,
  type DashboardLayout,
} from '../lib/dashboardLayout';
import {
  deleteWorkoutLog,
  fetchWorkoutLogs,
  getPendingWorkoutLogs,
  loadUserMeta,
  mergeBodyWeightLog,
  saveUserMeta,
  saveWorkoutLog,
  toDateKey,
  type BodyWeightEntry,
  type OnboardingData,
  type WorkoutGoal,
  type WorkoutLog,
} from '../lib/workoutStorage';
import {
  createDefaultGamification,
  normalizeGamification,
  withQuestClaim,
  withSeasonClaim,
  withShieldBought,
  withShieldSpent,
  weekStartKey,
} from '../lib/gamification/gamification';
import type { GamificationState } from '../lib/gamification/types';
import {
  WEEKLY_CHEST_ID,
  getTrainedMuscles,
  getWeekLogs,
  getWeekQuestStatus,
  isWeeklyChestReady,
} from '../lib/gamification/quests';
import { getSeasonReward, getSeasonState } from '../lib/gamification/season';
import { DAILY_SHIELD_PRICE, getDailyClaim, nextDailyState } from '../lib/gamification/daily';
import {
  buildAchievementContext,
  evaluateAchievements,
  getAchievement,
} from '../lib/gamification/achievements';
import {
  CHALLENGE_COINS_REWARD,
  CHALLENGE_XP_REWARD,
  getChallengeProgress,
} from '../lib/gamification/challenges';
import {
  enqueueMealAdd,
  enqueueMealRemove,
  getPendingMealOps,
  removeQueuedAdd,
  removeQueuedOp,
} from '../lib/mealQueue';
import {
  claimDuel as claimDuelRpc,
  fetchDuels,
  respondDuel as respondDuelRpc,
  sendDuel as sendDuelRpc,
  type Duel,
} from '../lib/duels';
import { claimDailyReward, claimSeasonReward } from '../lib/rewards';

export interface MuscleStat {
  level: number;
  exp: number;
}

export interface Item {
  id: string;
  name: string;
  type: 'weapon' | 'armor' | 'accessory';
  statBoost: { stat: 'Damage' | 'Armor' | 'HP' | 'Energy' | 'Crit' | 'Dodge'; value: number };
  rarity: 'Common' | 'Rare' | 'Epic' | 'Legendary';
}

export const generateRandomItem = (forcedRarity?: 'Common'|'Rare'|'Epic'|'Legendary'): Item => {
  const ITEM_DB = [
    { name: 'Miecz', type: 'weapon', stats: ['Damage', 'Crit'] },
    { name: 'Kastet', type: 'weapon', stats: ['Damage', 'Damage', 'Crit'] },
    { name: 'Topór', type: 'weapon', stats: ['Damage'] },
    { name: 'Sztylet', type: 'weapon', stats: ['Crit', 'Dodge', 'Damage'] },
    { name: 'Rękawice Oporowe', type: 'weapon', stats: ['Damage', 'Energy'] },
    { name: 'Katana', type: 'weapon', stats: ['Damage', 'Crit', 'Dodge'] },
    { name: 'Pancerz', type: 'armor', stats: ['Armor', 'HP'] },
    { name: 'Kevlar', type: 'armor', stats: ['Armor', 'Dodge'] },
    { name: 'Kamizelka', type: 'armor', stats: ['Armor', 'Energy', 'HP'] },
    { name: 'Hełm Taktyczny', type: 'armor', stats: ['Armor', 'HP'] },
    { name: 'Buty Wojskowe', type: 'armor', stats: ['Armor', 'Dodge'] },
    { name: 'Egzoszkielet', type: 'armor', stats: ['Armor', 'Damage'] },
    { name: 'Sygnet', type: 'accessory', stats: ['Energy', 'HP', 'Crit'] },
    { name: 'Łańcuch', type: 'accessory', stats: ['Damage', 'Armor'] },
    { name: 'Pas Bojowy', type: 'accessory', stats: ['HP', 'Energy', 'Armor'] },
    { name: 'Amulet Skupienia', type: 'accessory', stats: ['Crit', 'Dodge'] },
    { name: 'Zegarek Treningowy', type: 'accessory', stats: ['Energy', 'Dodge'] },
    { name: 'Opaska Wzmacniająca', type: 'accessory', stats: ['Damage', 'HP'] }
  ] as const;

  const PREFIXES = {
    Common: ['Zwykły', 'Przetarty', 'Ciężki', 'Stary', 'Treningowy'],
    Rare: ['Rzadki', 'Wzmocniony', 'Kuty', 'Wojskowy', 'Precyzyjny'],
    Epic: ['Epicki', 'Tytanowy', 'Krwawy', 'Okrutny', 'Mechaniczny'],
    Legendary: ['Mityczny', 'Wielki', 'Starożytny', 'Rozgrzany', 'Niezniszczalny']
  };

  const template = ITEM_DB[Math.floor(Math.random() * ITEM_DB.length)];
  const stat = template.stats[Math.floor(Math.random() * template.stats.length)] as 'Damage' | 'Armor' | 'HP' | 'Energy' | 'Crit' | 'Dodge';
  const type = template.type as 'weapon' | 'armor' | 'accessory';

  let rarity = forcedRarity;
  if (!rarity) {
     const rRoll = Math.random();
     if (rRoll > 0.95) rarity = 'Legendary';
     else if (rRoll > 0.8) rarity = 'Epic';
     else if (rRoll > 0.5) rarity = 'Rare';
     else rarity = 'Common';
  }

  const valMultiplier = rarity === 'Legendary' ? 5 : rarity === 'Epic' ? 3 : rarity === 'Rare' ? 1.5 : 1;
  let baseVal = Math.floor(Math.random() * 10) + 5;
  if(stat === 'Crit' || stat === 'Dodge') baseVal = Math.floor(Math.random() * 3) + 1;
  const val = Math.round(baseVal * valMultiplier);

  const prefixPool = PREFIXES[rarity!];
  const prefix = prefixPool[Math.floor(Math.random() * prefixPool.length)];

  let genderSuffix = '';
  if (template.name.endsWith('a')) genderSuffix = 'a';
  if (template.name.endsWith('e') || template.name.endsWith('y')) genderSuffix = 'e';

  let finalPrefix = prefix;
  if (genderSuffix === 'a' && prefix.endsWith('y')) finalPrefix = prefix.slice(0, -1) + 'a';
  if (genderSuffix === 'e' && prefix.endsWith('y')) finalPrefix = prefix.slice(0, -1) + 'e';
  if (prefix === 'Rzadki' && genderSuffix === 'a') finalPrefix = 'Rzadka';
  if (prefix === 'Rzadki' && genderSuffix === 'e') finalPrefix = 'Rzadkie';
  if (prefix === 'Epicki' && genderSuffix === 'a') finalPrefix = 'Epicka';
  if (prefix === 'Epicki' && genderSuffix === 'e') finalPrefix = 'Epickie';

  return {
     id: Math.random().toString(36).substring(7),
     name: `${finalPrefix} ${template.name}`,
     type,
     rarity: rarity!,
     statBoost: { stat, value: val }
  };
}

export interface UserProfile {
  id: string;
  email?: string;
  username: string;
  height: number;
  weight: number;
  streak: number;
  consumedCalories: number;
  lastLoginDate: string | null;
  achievements: string[];
  level: number;
  totalExp: number;
  muscleStats: Record<string, MuscleStat>;
  meals?: {
    id: string;
    name: string;
    calories: number;
    protein?: number;
    carbs?: number;
    fat?: number;
  }[];
  heroIcon?: string;
  heroColor?: string;
  friends?: string[];
  inventory?: Item[];
  equipped?: {
    weapon: Item | null;
    armor: Item | null;
    accessory: Item | null;
  };
  prestige?: number;
  coins: number;
  arenaFightsLeft: number;
  lastArenaReset: string;
  theme?: string;
  language?: string;
  aiEnabled?: boolean;
  aiConsentAt?: string | null;
}

interface AuthState {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  workoutLogs: WorkoutLog[];
  workoutLogsLoading: boolean;
  onboarding: OnboardingData | null;
  bodyWeightLog: BodyWeightEntry[];
  dashboardLayout: DashboardLayout;
  gamification: GamificationState;
  duels: Duel[];
  duelsLoading: boolean;
  login: (email: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  register: (email: string, pass: string, username: string, height: number, weight: number) => Promise<{ success: boolean; error?: string }>;
  requestPasswordReset: (email: string) => Promise<{ success: boolean; error?: string }>;
  updatePassword: (password: string) => Promise<{ success: boolean; error?: string }>;
  deleteAccount: () => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  loadUserData: (userId: string) => Promise<void>;
  loadWorkoutHistory: (userId?: string) => Promise<void>;
  saveWorkout: (workout: WorkoutLog) => Promise<WorkoutLog>;
  deleteWorkout: (workoutId: string) => Promise<void>;
  saveOnboarding: (data: OnboardingData) => Promise<void>;
  setGoal: (goal: WorkoutGoal) => Promise<void>;
  addBodyWeight: (weight: number, date?: string) => Promise<void>;
  saveDashboardLayout: (layout: DashboardLayout) => Promise<void>;
  initSession: () => Promise<void>;
  gainExp: (muscles: string[], amount: number) => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  checkStreak: () => Promise<void>;
  awardAchievement: (achievementId: string) => Promise<void>;
  logMeal: (name: string, calories: number, macros?: Macros) => Promise<void>;
  removeMeal: (id: string, calories: number) => Promise<void>;
  syncPendingMeals: () => Promise<void>;
  addFriend: (username: string) => Promise<void>;
  removeFriend: (username: string) => Promise<void>;
  lootItem: (item: Item) => Promise<void>;
  equipItem: (itemId: string, slot: 'weapon' | 'armor' | 'accessory') => Promise<void>;
  unequipItem: (slot: 'weapon' | 'armor' | 'accessory') => Promise<void>;
  addPrestige: (amount: number) => Promise<void>;
  addCoins: (amount: number) => Promise<void>;
  deductCoins: (amount: number) => Promise<boolean>;
  useArenaFight: () => Promise<boolean>;
  saveGamification: (next: GamificationState) => Promise<void>;
  claimQuest: (questId: string) => Promise<{ xp: number; coins: number } | null>;
  claimWeeklyChest: () => Promise<Item | null>;
  claimSeasonRewards: () => Promise<{ coins: number; items: Item[]; levels: number[] } | null>;
  claimDailyBonus: () => Promise<{ day: number; coins: number; xp: number; shield: number; item: Item | null } | null>;
  buyStreakShield: () => Promise<boolean>;
  createChallenge: (friend: string, target: number) => Promise<boolean>;
  claimChallenge: () => Promise<{ coins: number; xp: number } | null>;
  setPlayerTitle: (achievementId: string | null) => Promise<void>;
  syncAchievements: () => Promise<string[]>;
  loadDuels: () => Promise<void>;
  sendDuel: (friend: string, target: number) => Promise<{ ok: boolean; error?: string }>;
  respondDuel: (duelId: string, accept: boolean) => Promise<{ ok: boolean; error?: string }>;
  claimDuel: (duelId: string) => Promise<{ ok: boolean; error?: string }>;
}

export const INITIAL_MUSCLES = ['Chest', 'Back', 'Legs', 'Arms', 'Core', 'Shoulders'];

const pendingAchievements = new Set<string>();

/**
 * Serializuje operacje na złocie i EXP. Bez tego dwa równoległe odbiory
 * nagród czytały ten sam stan i jedno z nich nadpisywało drugie.
 */
let economyQueue: Promise<unknown> = Promise.resolve();
const enqueueEconomy = <T,>(task: () => Promise<T>): Promise<T> => {
  const run = economyQueue.then(task, task);
  economyQueue = run.then(() => undefined, () => undefined);
  return run;
};

export const EXP_TO_NEXT_LEVEL = (level: number) => 100 * level;

export { calculateBMR };

export const getPrestigeRank = (prestige: number = 0) => {
  const RANKS = [
    { name: 'Osiłek', color: '#7f8790', min: 0 },
    { name: 'Adept', color: '#7f8790', min: 200 },
    { name: 'Wojownik', color: '#aab2bc', min: 500 },
    { name: 'Weteran', color: '#aab2bc', min: 1000 },
    { name: 'Brązowy Gladiator', color: '#b0b7bf', min: 2000 },
    { name: 'Srebrny Gwardzista', color: '#b0b7bf', min: 3500 },
    { name: 'Złoty Czempion', color: '#c0a878', min: 5500 },
    { name: 'Diamentowy Tytan', color: '#c0a878', min: 8000 },
    { name: 'Mistrz Areny', color: '#c0a878', min: 12000 },
    { name: 'Żywa Legenda', color: '#c0a878', min: 18000 },
  ];

  for (let i = RANKS.length - 1; i >= 0; i--) {
     if (prestige >= RANKS[i].min) return RANKS[i];
  }
  return RANKS[0];
};

// ——— Supabase row types ———
interface ProfileRow {
  id: string;
  username: string;
  height: number;
  weight: number;
  level: number;
  total_exp: number;
  streak: number;
  consumed_calories: number;
  last_login_date: string | null;
  hero_icon: string | null;
  hero_color: string | null;
  coins: number;
  prestige: number;
  arena_fights_left: number;
  last_arena_reset: string | null;
  friends: string[] | null;
  theme: string | null;
  language: string | null;
  ai_enabled?: boolean | null;
  ai_consent_at?: string | null;
}

type ProfileUpdateRow = Partial<Omit<ProfileRow, 'id'>> & { updated_at?: string };

interface MuscleStatRow {
  user_id: string;
  muscle_name: string;
  level: number;
  exp: number;
}

interface InventoryRow {
  id: string;
  user_id: string;
  name: string;
  type: Item['type'];
  rarity: Item['rarity'];
  stat_boost_stat: Item['statBoost']['stat'];
  stat_boost_value: number;
}

interface EquippedItemsRow {
  user_id: string;
  weapon_id: string | null;
  armor_id: string | null;
  accessory_id: string | null;
}

interface MealRow {
  id: string;
  user_id: string;
  name: string;
  calories: number;
  protein?: number | null;
  carbs?: number | null;
  fat?: number | null;
  logged_date: string;
}

interface AchievementRow {
  user_id: string;
  achievement_id: string;
}

// Helper: map DB row to UserProfile format
const mapProfileFromDB = (
  profile: ProfileRow,
  muscleStats: MuscleStatRow[],
  achievements: string[],
  inventory: Item[],
  equipped: UserProfile['equipped'],
  meals: MealRow[]
): UserProfile => ({
  id: profile.id,
  username: profile.username,
  height: profile.height,
  weight: profile.weight,
  level: profile.level,
  totalExp: profile.total_exp,
  streak: profile.streak,
  consumedCalories: profile.consumed_calories,
  lastLoginDate: profile.last_login_date,
  heroIcon: profile.hero_icon || undefined,
  heroColor: profile.hero_color || undefined,
  coins: profile.coins,
  prestige: profile.prestige,
  arenaFightsLeft: profile.arena_fights_left,
  lastArenaReset: profile.last_arena_reset || '',
  friends: profile.friends || [],
  achievements,
  muscleStats: muscleStats.reduce((acc: Record<string, MuscleStat>, ms) => {
    acc[ms.muscle_name] = { level: ms.level, exp: ms.exp };
    return acc;
  }, {}),
  inventory,
  equipped: {
    weapon: equipped?.weapon || null,
    armor: equipped?.armor || null,
    accessory: equipped?.accessory || null,
  },
  meals: meals.map(m => ({
    id: m.id,
    name: m.name,
    calories: m.calories,
    protein: m.protein ?? undefined,
    carbs: m.carbs ?? undefined,
    fat: m.fat ?? undefined,
  })),
  theme: profile.theme || 'dark',
  language: profile.language || 'pl',
  aiEnabled: profile.ai_enabled ?? false,
  aiConsentAt: profile.ai_consent_at ?? null,
});

export const useAuthStore = create<AuthState>()((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  workoutLogs: [],
  workoutLogsLoading: false,
  onboarding: null,
  bodyWeightLog: [],
  dashboardLayout: normalizeDashboardLayout(DEFAULT_DASHBOARD_LAYOUT),
  gamification: createDefaultGamification(),
  duels: [],
  duelsLoading: false,

  initSession: async () => {
    try {
      const { data: { session }, error } = await supabase.auth.getSession();
      if (error) {
        console.error('Błąd pobierania sesji:', error);
        set({ isLoading: false });
      } else if (session?.user) {
        await get().loadUserData(session.user.id);
      } else {
        set({ isLoading: false });
      }
    } catch (err) {
      console.error('Wyjątek podczas pobierania sesji:', err);
      set({ isLoading: false });
    }

    supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        const currentUser = get().user;
        if (!currentUser || currentUser.id !== session.user.id) {
          await get().loadUserData(session.user.id);
        }
      } else if (event === 'SIGNED_OUT') {
        set({ user: null, isAuthenticated: false, isLoading: false });
      }
    });
  },

  loadUserData: async (userId: string) => {
    try {
      const today = new Date().toISOString().split('T')[0];

      const [profileRes, muscleRes, achieveRes, inventoryRes, equippedRes, mealsRes, meta] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', userId).single(),
        supabase.from('muscle_stats').select('*').eq('user_id', userId),
        supabase.from('achievements').select('achievement_id').eq('user_id', userId),
        supabase.from('inventory').select('*').eq('user_id', userId),
        supabase.from('equipped_items').select('*').eq('user_id', userId).single(),
        supabase.from('meals').select('*').eq('user_id', userId).eq('logged_date', today),
        loadUserMeta(userId),
      ]);

      if (profileRes.error || !profileRes.data) {
        set({ isLoading: false });
        return;
      }

      const profileRow = profileRes.data as ProfileRow;
      const muscleRows = (muscleRes.data ?? []) as MuscleStatRow[];
      const achievementRows = (achieveRes.data ?? []) as Pick<AchievementRow, 'achievement_id'>[];
      const inventoryRows = (inventoryRes.data ?? []) as InventoryRow[];
      const equippedRow = equippedRes.data as EquippedItemsRow | null;
      const mealRows = (mealsRes.data ?? []) as MealRow[];

      // Map inventory items. Equipped rows stay in the DB, but the backpack
      // should only show items that are not currently worn.
      const allInventoryItems: Item[] = inventoryRows.map(row => ({
        id: row.id,
        name: row.name,
        type: row.type,
        rarity: row.rarity,
        statBoost: { stat: row.stat_boost_stat, value: row.stat_boost_value }
      }));

      // Map equipped items (resolve from inventory)
      const equippedWeapon = equippedRow?.weapon_id ? inventoryRows.find(i => i.id === equippedRow.weapon_id) : null;
      const equippedArmor = equippedRow?.armor_id ? inventoryRows.find(i => i.id === equippedRow.armor_id) : null;
      const equippedAccessory = equippedRow?.accessory_id ? inventoryRows.find(i => i.id === equippedRow.accessory_id) : null;

      const mapItem = (row: InventoryRow | null | undefined): Item | null => row ? ({
        id: row.id, name: row.name, type: row.type, rarity: row.rarity,
        statBoost: { stat: row.stat_boost_stat, value: row.stat_boost_value }
      }) : null;

      const equipped = {
        weapon: mapItem(equippedWeapon),
        armor: mapItem(equippedArmor),
        accessory: mapItem(equippedAccessory),
      };
      const equippedIds = new Set(
        [equippedRow?.weapon_id, equippedRow?.armor_id, equippedRow?.accessory_id]
          .filter((id): id is string => Boolean(id))
      );
      const inventoryItems = allInventoryItems.filter(item => !equippedIds.has(item.id));

      const achievements = Array.from(new Set(achievementRows.map(a => a.achievement_id)));
      const pendingMealOps = getPendingMealOps(userId);
      const pendingRemovals = new Set(
        pendingMealOps
          .filter((op): op is Extract<typeof op, { type: 'remove' }> => op.type === 'remove')
          .map(op => op.remoteId)
      );
      const localMeals: MealRow[] = pendingMealOps
        .filter((op): op is Extract<typeof op, { type: 'add' }> => op.type === 'add' && op.date === today)
        .map(op => ({
          id: op.localId,
          user_id: userId,
          name: op.name,
          calories: op.calories,
          protein: op.macros.protein,
          carbs: op.macros.carbs,
          fat: op.macros.fat,
          logged_date: op.date,
        }))
        .filter(meal => !mealRows.some(row => (
          row.name === meal.name && Number(row.calories) === Number(meal.calories)
        )));
      const meals = [
        ...mealRows.filter(meal => !pendingRemovals.has(meal.id)),
        ...localMeals,
      ];

      // `consumed_calories` is a cache of today's meals. Recompute it on load so
      // the daily counter resets after midnight even if the profile row still
      // holds yesterday's total. If the meals query failed, keep the stored value.
      const todayCalories = mealsRes.error && localMeals.length === 0
        ? (profileRow.consumed_calories || 0)
        : meals.reduce((sum, meal) => sum + (Number(meal.calories) || 0), 0);

      if (!mealsRes.error && todayCalories !== profileRow.consumed_calories) {
        void supabase
          .from('profiles')
          .update({ consumed_calories: todayCalories, updated_at: new Date().toISOString() })
          .eq('id', userId);
      }

      const userProfile = mapProfileFromDB(
        { ...profileRow, consumed_calories: todayCalories },
        muscleRows,
        achievements,
        inventoryItems,
        equipped,
        meals
      );

      const bodyWeightLog = meta.bodyWeightLog.length
        ? meta.bodyWeightLog
        : [{ date: today, weight: userProfile.weight || 70 }];

      set({
        user: userProfile,
        isAuthenticated: true,
        isLoading: false,
        onboarding: meta.onboarding,
        bodyWeightLog,
        dashboardLayout: meta.dashboardLayout,
        gamification: normalizeGamification(meta.gamification),
      });
      void get().loadWorkoutHistory(userId);
      void get().syncPendingMeals();
      void get().loadDuels();
    } catch {
      set({ isLoading: false });
    }
  },

  loadWorkoutHistory: async (userIdParam?: string) => {
    const userId = userIdParam || get().user?.id;
    if (!userId) return;

    set({ workoutLogsLoading: true });
    try {
      const pendingBefore = getPendingWorkoutLogs(userId);
      const workoutLogs = await fetchWorkoutLogs(userId);
      set({ workoutLogs, workoutLogsLoading: false });

      const syncedIds = new Set(
        workoutLogs.filter(item => !item.pendingSync).map(item => item.id)
      );
      const syncedSignatures = new Set(
        workoutLogs
          .filter(item => !item.pendingSync)
          .map(item => `${item.name}|${item.completedAt}`)
      );
      const newlySynced = pendingBefore.filter(item => (
        syncedIds.has(item.id) || syncedSignatures.has(`${item.name}|${item.completedAt}`)
      ));
      for (const workout of newlySynced) {
        await get().gainExp(workout.muscles, workout.expGained);

        const current = get().user;
        if (!current) continue;
        const owned = current.achievements || [];
        const syncedCount = get().workoutLogs.filter(item => !item.pendingSync).length;
        if (!owned.includes('First Steps') && syncedCount <= 1) {
          await get().awardAchievement('First Steps');
        }
        if (workout.totalVolume > 1000 && !owned.includes('Heavy Lifter')) {
          await get().awardAchievement('Heavy Lifter');
        }
        if (workout.prs.length > 0 && !owned.includes('PR Hunter')) {
          await get().awardAchievement('PR Hunter');
        }
      }
    } catch {
      set({ workoutLogsLoading: false });
    }
  },

  saveWorkout: async (workout) => {
    const { user } = get();
    if (!user) return workout;

    const saved = await saveWorkoutLog(user.id, workout);
    set(state => ({
      workoutLogs: [
        saved,
        ...state.workoutLogs.filter(item => item.id !== saved.id),
      ].sort((a, b) => b.completedAt.localeCompare(a.completedAt)),
    }));

    // Offline saves are granted EXP only after the sync succeeds.
    if (!saved.pendingSync) {
      await get().gainExp(saved.muscles, saved.expGained);

      const current = get().user;
      if (current) {
        if (current.totalExp === 0 && !(current.achievements || []).includes('First Steps')) {
          await get().awardAchievement('First Steps');
        }
        if (saved.totalVolume > 1000 && !(current.achievements || []).includes('Heavy Lifter')) {
          await get().awardAchievement('Heavy Lifter');
        }
        if (saved.prs.length > 0 && !(current.achievements || []).includes('PR Hunter')) {
          await get().awardAchievement('PR Hunter');
        }
      }
    }

    return saved;
  },

  deleteWorkout: async (workoutId) => {
    const { user } = get();
    if (!user) return;

    await deleteWorkoutLog(user.id, workoutId);
    set(state => ({
      workoutLogs: state.workoutLogs.filter(item => item.id !== workoutId),
    }));
  },

  saveOnboarding: async (data) => {
    const { user, bodyWeightLog } = get();
    if (!user) return;

    set({ onboarding: data });
    const weights = bodyWeightLog.length
      ? bodyWeightLog
      : [{ date: toDateKey(new Date()), weight: user.weight || 70 }];
    set({ bodyWeightLog: weights });
    await saveUserMeta(user.id, { onboarding: data, body_weight_log: weights });
  },

  setGoal: async (goal) => {
    const { user, onboarding } = get();
    if (!user) return;

    const base: OnboardingData = onboarding ?? {
      goal,
      level: 'beginner',
      daysPerWeek: 3,
      equipment: 'full_gym',
      planId: recommendPlanId('beginner', 'full_gym', 3),
      targetCalories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      completedAt: new Date().toISOString(),
    };
    const targets = calculateTargets(user.weight || 70, user.height || 175, goal, base.daysPerWeek);

    await get().saveOnboarding({
      ...base,
      goal,
      targetCalories: targets.targetCalories,
      protein: targets.protein,
      carbs: targets.carbs,
      fat: targets.fat,
    });
  },

  saveDashboardLayout: async (layout) => {
    const { user } = get();
    if (!user) return;

    const normalized = normalizeDashboardLayout(layout);
    set({ dashboardLayout: normalized });
    await saveUserMeta(user.id, { dashboard_layout: normalized });
  },

  addBodyWeight: async (weight, date) => {
    const { user, bodyWeightLog } = get();
    if (!user || !Number.isFinite(weight) || weight <= 0) return;

    const entryDate = date || toDateKey(new Date());
    const updated = mergeBodyWeightLog(bodyWeightLog, weight, entryDate);
    set({ bodyWeightLog: updated });
    await saveUserMeta(user.id, { body_weight_log: updated });

    if (entryDate === toDateKey(new Date()) && weight !== user.weight) {
      const { error } = await supabase.from('profiles').update({
        weight,
        updated_at: new Date().toISOString(),
      }).eq('id', user.id);
      if (error) {
        console.error('Nie udało się zapisać masy ciała:', error);
      }
      set(state => ({
        user: state.user ? { ...state.user, weight } : null,
      }));
    }
  },

  login: async (email, pass) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password: pass });
      if (error) return { success: false, error: 'Nieprawidłowy email lub hasło.' };
      return { success: true };
    } catch (e: unknown) {
      console.error('Błąd logowania:', e);
      return { success: false, error: 'Brak połączenia z internetem lub serwerem (Failed to fetch).' };
    }
  },

  register: async (email, pass, username, height, weight) => {
    try {
      // Check if username is taken
      const botNames = ['arnold s.', 'ronnie c.', 'chris b.', 'sam s.', 'david l.', 'noel d.', 'alex e.', 'max f.', 'jeff g.', 'tom h.'];
      if (botNames.includes(username.trim().toLowerCase())) {
        return { success: false, error: 'Ta nazwa gladiatora jest już zajęta!' };
      }

      // Allow registration to proceed even if RLS blocks checking the username (as anonymous user)
      let existing = null;
      try {
        const { data } = await supabase
          .from('profiles')
          .select('id')
          .ilike('username', username.trim())
          .maybeSingle();
        existing = data;
      } catch (checkErr) {
        console.warn('Nie udało się sprawdzić unikalności nicku (prawdopodobnie RLS):', checkErr);
      }

      if (existing) return { success: false, error: 'Ta nazwa gladiatora jest już zajęta!' };

      const { error } = await supabase.auth.signUp({
        email,
        password: pass,
        options: {
          data: { username: username.trim(), height, weight }
        }
      });

      if (error) {
        let errMsg = error.message;
        if (
          errMsg.toLowerCase().includes('already registered') || 
          errMsg.toLowerCase().includes('email already exists') || 
          errMsg.toLowerCase().includes('email_exists')
        ) {
          errMsg = 'Konto o tym adresie e-mail jest już zarejestrowane.';
        } else if (errMsg.includes('Ta nazwa gladiatora jest już zajęta!')) {
          errMsg = 'Ta nazwa gladiatora jest już zajęta!';
        } else if (errMsg.toLowerCase().includes('password should be') || errMsg.toLowerCase().includes('password is too weak')) {
          errMsg = 'Hasło musi mieć co najmniej 6 znaków.';
        }
        return { success: false, error: errMsg };
      }
      try {
        sessionStorage.setItem('fitquest_new_signup', '1');
      } catch {
        // Session storage may be unavailable; onboarding still shows as a dashboard card.
      }
      return { success: true };
    } catch (e: unknown) {
      console.error('Błąd rejestracji:', e);
      return { success: false, error: 'Brak połączenia z internetem lub serwerem (Failed to fetch). Upewnij się, że masz połączenie z siecią i poprawnie skonfigurowany plik .env.' };
    }
  },

  requestPasswordReset: async (email) => {
    try {
      const configuredUrl = import.meta.env.VITE_APP_URL as string | undefined;
      const origin = configuredUrl || window.location.origin;
      const redirectTo = `${origin.replace(/\/$/, '')}/reset-password`;
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
      if (error) return { success: false, error: error.message };
      return { success: true };
    } catch (e: unknown) {
      console.error('Błąd wysyłania linku resetującego hasło:', e);
      return { success: false, error: 'Brak połączenia z internetem lub serwerem.' };
    }
  },

  updatePassword: async (password) => {
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) return { success: false, error: error.message };
      return { success: true };
    } catch (e: unknown) {
      console.error('Błąd zmiany hasła:', e);
      return { success: false, error: 'Brak połączenia z internetem lub serwerem.' };
    }
  },

  deleteAccount: async () => {
    try {
      const { error } = await supabase.rpc('delete_own_account');
      if (error) {
        console.error('Nie udało się usunąć konta:', error);
        return {
          success: false,
          error: error.message.includes('function')
            ? 'Funkcja usuwania konta nie jest wdrożona. Uruchom migrację Supabase.'
            : error.message,
        };
      }
      await get().logout();
      return { success: true };
    } catch (e: unknown) {
      console.error('Błąd usuwania konta:', e);
      return { success: false, error: 'Brak połączenia z internetem lub serwerem.' };
    }
  },

  logout: async () => {
    await supabase.auth.signOut();
    set({
      user: null,
      isAuthenticated: false,
      workoutLogs: [],
      workoutLogsLoading: false,
      onboarding: null,
      bodyWeightLog: [],
      dashboardLayout: normalizeDashboardLayout(DEFAULT_DASHBOARD_LAYOUT),
      gamification: createDefaultGamification(),
      duels: [],
      duelsLoading: false,
    });
  },

  updateProfile: async (updates) => {
    const { user } = get();
    if (!user) return;

    const dbUpdates: ProfileUpdateRow = {};
    if (updates.username !== undefined) dbUpdates.username = updates.username;
    if (updates.height !== undefined) dbUpdates.height = updates.height;
    if (updates.weight !== undefined) dbUpdates.weight = updates.weight;
    if (updates.heroIcon !== undefined) dbUpdates.hero_icon = updates.heroIcon;
    if (updates.heroColor !== undefined) dbUpdates.hero_color = updates.heroColor;
    if (updates.level !== undefined) dbUpdates.level = updates.level;
    if (updates.totalExp !== undefined) dbUpdates.total_exp = updates.totalExp;
    if (updates.streak !== undefined) dbUpdates.streak = updates.streak;
    if (updates.consumedCalories !== undefined) dbUpdates.consumed_calories = updates.consumedCalories;
    if (updates.lastLoginDate !== undefined) dbUpdates.last_login_date = updates.lastLoginDate;
    if (updates.coins !== undefined) dbUpdates.coins = updates.coins;
    if (updates.prestige !== undefined) dbUpdates.prestige = updates.prestige;
    if (updates.arenaFightsLeft !== undefined) dbUpdates.arena_fights_left = updates.arenaFightsLeft;
    if (updates.lastArenaReset !== undefined) dbUpdates.last_arena_reset = updates.lastArenaReset;
    if (updates.friends !== undefined) dbUpdates.friends = updates.friends;
    if (updates.theme !== undefined) dbUpdates.theme = updates.theme;
    if (updates.language !== undefined) dbUpdates.language = updates.language;
    if (updates.aiEnabled !== undefined) dbUpdates.ai_enabled = updates.aiEnabled;
    if (updates.aiConsentAt !== undefined) dbUpdates.ai_consent_at = updates.aiConsentAt;
    dbUpdates.updated_at = new Date().toISOString();

    const { error: updateError } = await supabase.from('profiles').update(dbUpdates).eq('id', user.id);
    if (updateError) {
      console.error('Nie udało się zapisać profilu:', updateError);
    }
    set(state => ({ user: state.user ? { ...state.user, ...updates } : null }));

    if (
      updates.weight !== undefined &&
      Number.isFinite(updates.weight) &&
      updates.weight > 0 &&
      updates.weight !== user.weight
    ) {
      await get().addBodyWeight(updates.weight);
    }
  },

  checkStreak: async () => {
    const { user } = get();
    if (!user) return;

    const today = new Date().toISOString().split('T')[0];
    if (user.lastLoginDate === today) {
      // Napraw starsze konta, w których seria zapisała się jako 0.
      if ((user.streak || 0) === 0) await get().updateProfile({ streak: 1 });
      return;
    }

    const lastLogin = new Date(user.lastLoginDate || today);
    const currentDate = new Date(today);
    const diffDays = Math.round((currentDate.getTime() - lastLogin.getTime()) / (1000 * 60 * 60 * 24));

    let newStreak = user.streak || 0;
    if (!user.lastLoginDate) newStreak = 1;
    else if (diffDays === 1) newStreak += 1;
    else if (diffDays > 1) {
      const { gamification } = get();
      if (diffDays === 2 && gamification.daily.shields > 0) {
        // Tarcza serii chroni jeden opuszczony dzień.
        newStreak += 1;
        const next = withShieldSpent(gamification);
        set({ gamification: next });
        void saveUserMeta(user.id, { gamification: next });
      } else {
        newStreak = 0;
      }
    }

    await get().updateProfile({
      streak: newStreak,
      consumedCalories: 0,
      meals: [],
      lastLoginDate: today
    });
  },

  gainExp: (muscles, amount) => enqueueEconomy(async () => {
    const { user } = get();
    if (!user) return;

    let newLevel = user.level;
    let newTotalExp = user.totalExp + amount;

    while (newLevel < 1000 && newTotalExp >= EXP_TO_NEXT_LEVEL(newLevel)) {
      newTotalExp -= EXP_TO_NEXT_LEVEL(newLevel);
      newLevel += 1;
    }
    if (newLevel >= 1000) { newLevel = 1000; newTotalExp = 0; }

    const updatedMuscleStats = { ...user.muscleStats };
    const muscleUpdates: { muscle_name: string; level: number; exp: number }[] = [];

    muscles.forEach(m => {
      if (updatedMuscleStats[m]) {
        const ms = { ...updatedMuscleStats[m] };
        ms.exp += amount;
        while (ms.level < 1000 && ms.exp >= EXP_TO_NEXT_LEVEL(ms.level)) {
          ms.exp -= EXP_TO_NEXT_LEVEL(ms.level);
          ms.level += 1;
        }
        if (ms.level >= 1000) { ms.level = 1000; ms.exp = 0; }
        updatedMuscleStats[m] = ms;
        muscleUpdates.push({ muscle_name: m, level: ms.level, exp: ms.exp });
      }
    });

    // Update DB
    const { error: profileError } = await supabase.from('profiles').update({
      level: newLevel,
      total_exp: newTotalExp,
      updated_at: new Date().toISOString()
    }).eq('id', user.id);

    if (profileError) {
      console.error('Nie udało się zapisać EXP profilu:', profileError);
      return;
    }

    for (const mu of muscleUpdates) {
      const { error: muscleError } = await supabase.from('muscle_stats')
        .update({ level: mu.level, exp: mu.exp })
        .eq('user_id', user.id)
        .eq('muscle_name', mu.muscle_name);
      if (muscleError) {
        console.error(`Nie udało się zapisać EXP mięśnia ${mu.muscle_name}:`, muscleError);
      }
    }

    set(state => ({
      user: state.user ? {
        ...state.user,
        level: newLevel,
        totalExp: newTotalExp,
        muscleStats: updatedMuscleStats
      } : null
    }));
  }),

  awardAchievement: async (achievementId) => {
    const { user } = get();
    if (!user) return;
    if ((get().user?.achievements || []).includes(achievementId)) return;
    if (pendingAchievements.has(achievementId)) return;

    pendingAchievements.add(achievementId);
    try {
      const { error } = await supabase.from('achievements').insert({ user_id: user.id, achievement_id: achievementId });
      if (error && error.code !== '23505' && error.code !== '409') {
        console.error('Nie udało się przyznać osiągnięcia:', error);
        return;
      }
      set(state => {
        if (!state.user) return state;
        const current = state.user.achievements || [];
        if (current.includes(achievementId)) return state;
        return {
          user: { ...state.user, achievements: [...current, achievementId] },
        };
      });

      // Pierwszy zdobyty tytuł ustawiamy automatycznie, żeby był od razu widoczny.
      const achievement = getAchievement(achievementId);
      if (achievement?.title && !get().gamification.title) {
        const next = { ...get().gamification, title: achievementId };
        set({ gamification: next });
        await saveUserMeta(user.id, { gamification: next });
      }
    } finally {
      pendingAchievements.delete(achievementId);
    }
  },

  logMeal: (name, calories, macros) => enqueueEconomy(async () => {
    const { user } = get();
    if (!user) return;

    const parsedMacros = macros ?? parseMacros(name);
    const today = new Date().toISOString().split('T')[0];

    const addLocalMeal = () => {
      const localId = `local_${crypto.randomUUID()}`;
      enqueueMealAdd(user.id, {
        localId,
        name,
        calories,
        macros: parsedMacros,
        date: today,
      });
      set(state => ({
        user: state.user ? {
          ...state.user,
          consumedCalories: (state.user.consumedCalories || 0) + calories,
          meals: [...(state.user.meals || []), {
            id: localId,
            name,
            calories,
            protein: parsedMacros.protein,
            carbs: parsedMacros.carbs,
            fat: parsedMacros.fat,
          }],
        } : null,
      }));
    };

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      addLocalMeal();
      return;
    }

    const baseRow = {
      user_id: user.id,
      name,
      calories,
      logged_date: today
    };
    const rowWithMacros = {
      ...baseRow,
      protein: parsedMacros.protein,
      carbs: parsedMacros.carbs,
      fat: parsedMacros.fat
    };

    let { data, error } = await supabase.from('meals').insert(rowWithMacros).select().single();

    // Older Supabase projects may not have the macro migration yet. Keep the
    // name suffix as a fallback instead of blocking the meal log.
    if (error && (error.code === '42703' || error.code === 'PGRST204')) {
      const retry = await supabase.from('meals').insert(baseRow).select().single();
      data = retry.data;
      error = retry.error;
    }

    if (error || !data) {
      console.warn('Posiłek zapisany lokalnie — synchronizacja później:', error);
      addLocalMeal();
      return;
    }

    const newMeal = {
      id: data.id,
      name,
      calories,
      protein: parsedMacros.protein,
      carbs: parsedMacros.carbs,
      fat: parsedMacros.fat,
    };
    await supabase.from('profiles').update({
      consumed_calories: (user.consumedCalories || 0) + calories,
      updated_at: new Date().toISOString()
    }).eq('id', user.id);

    set(state => ({
      user: state.user ? {
        ...state.user,
        consumedCalories: (state.user.consumedCalories || 0) + calories,
        meals: [...(state.user.meals || []), newMeal]
      } : null
    }));
  }),

  removeMeal: (id, calories) => enqueueEconomy(async () => {
    const { user } = get();
    if (!user) return;

    const today = new Date().toISOString().split('T')[0];
    const isLocal = id.startsWith('local_');
    const online = typeof navigator === 'undefined' || navigator.onLine;

    if (isLocal) {
      removeQueuedAdd(user.id, id);
    } else if (!online) {
      enqueueMealRemove(user.id, id, today);
    } else {
      const { error: deleteError } = await supabase.from('meals').delete().eq('id', id);
      if (deleteError) {
        console.warn('Nie udało się usunąć posiłku online — ponowna próba później:', deleteError);
        enqueueMealRemove(user.id, id, today);
      }
    }

    const remainingMeals = (user.meals || []).filter(meal => meal.id !== id);
    const newCalories = remainingMeals.length > 0 || (user.meals || []).length > 0
      ? remainingMeals.reduce((sum, meal) => sum + (meal.calories || 0), 0)
      : Math.max(0, (user.consumedCalories || 0) - calories);
    const { error: profileError } = await supabase.from('profiles').update({
      consumed_calories: newCalories,
      updated_at: new Date().toISOString()
    }).eq('id', user.id);
    if (profileError && online) {
      console.error('Nie udało się zaktualizować kalorii:', profileError);
    }

    set(state => ({
      user: state.user ? {
        ...state.user,
        consumedCalories: newCalories,
        meals: remainingMeals
      } : null
    }));
  }),

  syncPendingMeals: () => enqueueEconomy(async () => {
    const { user } = get();
    if (!user) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;

    const ops = getPendingMealOps(user.id);
    if (ops.length === 0) return;

    for (const op of ops) {
      if (op.type === 'add') {
        const row = {
          user_id: user.id,
          name: op.name,
          calories: op.calories,
          logged_date: op.date,
          protein: op.macros.protein,
          carbs: op.macros.carbs,
          fat: op.macros.fat,
        };
        let { data, error } = await supabase.from('meals').insert(row).select().single();
        if (error && (error.code === '42703' || error.code === 'PGRST204')) {
          const retry = await supabase.from('meals').insert({
            user_id: user.id,
            name: op.name,
            calories: op.calories,
            logged_date: op.date,
          }).select().single();
          data = retry.data;
          error = retry.error;
        }
        if (!error && data) {
          set(state => ({
            user: state.user ? {
              ...state.user,
              meals: (state.user.meals || []).map(meal => (
                meal.id === op.localId ? { ...meal, id: data.id } : meal
              )),
            } : null,
          }));
          removeQueuedOp(user.id, op);
        }
        continue;
      }

      const { error } = await supabase.from('meals').delete().eq('id', op.remoteId);
      if (!error) removeQueuedOp(user.id, op);
    }
  }),

  addFriend: async (username) => {
    const { user } = get();
    if (!user) return;
    const trimmed = username.trim();
    if (!trimmed) return;
    const { data, error } = await supabase.rpc('add_friend_by_username', { p_username: trimmed });
    if (error) return;
    const friends = Array.isArray((data as { friends?: string[] } | null)?.friends)
      ? (data as { friends: string[] }).friends
      : Array.from(new Set([...(user.friends || []), trimmed]));
    set(state => ({
      user: state.user ? { ...state.user, friends } : null,
    }));
  },

  removeFriend: async (username) => {
    const { user } = get();
    if (!user) return;
    const { data, error } = await supabase.rpc('remove_friend_by_username', { p_username: username });
    if (error) return;
    const friends = Array.isArray((data as { friends?: string[] } | null)?.friends)
      ? (data as { friends: string[] }).friends
      : (user.friends || []).filter(friend => friend !== username);
    set(state => ({
      user: state.user ? { ...state.user, friends } : null,
    }));
  },

  lootItem: async (item: Item) => {
    const { user } = get();
    if (!user) return;

    const { error } = await supabase.from('inventory').insert({
      id: item.id,
      user_id: user.id,
      name: item.name,
      type: item.type,
      rarity: item.rarity,
      stat_boost_stat: item.statBoost.stat,
      stat_boost_value: item.statBoost.value
    });

    if (error) {
      console.error('Nie udało się dodać przedmiotu do ekwipunku:', error);
      return;
    }

    set(state => ({
      user: state.user ? {
        ...state.user,
        inventory: [...(state.user.inventory || []), item]
      } : null
    }));
  },

  equipItem: async (itemId, slot) => {
    const { user } = get();
    if (!user) return;

    const inventory = user.inventory || [];
    const equipped = user.equipped || { weapon: null, armor: null, accessory: null };
    const itemToEquip = inventory.find(i => i.id === itemId);
    if (!itemToEquip) return;

    const currentInSlot = equipped[slot];
    const newInventory = inventory.filter(i => i.id !== itemId);
    if (currentInSlot) newInventory.push(currentInSlot);

    const slotColumn = slot === 'weapon' ? 'weapon_id' : slot === 'armor' ? 'armor_id' : 'accessory_id';
    const { error } = await supabase
      .from('equipped_items')
      .upsert({ user_id: user.id, [slotColumn]: itemId }, { onConflict: 'user_id' });

    if (error) {
      console.error('Nie udało się założyć przedmiotu:', error);
      return;
    }

    set(state => ({
      user: state.user ? {
        ...state.user,
        inventory: newInventory,
        equipped: { ...equipped, [slot]: itemToEquip }
      } : null
    }));
  },

  unequipItem: async (slot) => {
    const { user } = get();
    if (!user) return;

    const equipped = user.equipped || { weapon: null, armor: null, accessory: null };
    const itemToUnequip = equipped[slot];
    if (!itemToUnequip) return;

    const slotColumn = slot === 'weapon' ? 'weapon_id' : slot === 'armor' ? 'armor_id' : 'accessory_id';
    const { error } = await supabase
      .from('equipped_items')
      .upsert({ user_id: user.id, [slotColumn]: null }, { onConflict: 'user_id' });

    if (error) {
      console.error('Nie udało się zdjąć przedmiotu:', error);
      return;
    }

    set(state => ({
      user: state.user ? {
        ...state.user,
        inventory: [...(state.user.inventory || []), itemToUnequip],
        equipped: { ...equipped, [slot]: null }
      } : null
    }));
  },

  addPrestige: async (amount: number) => enqueueEconomy(async () => {
    const { user } = get();
    if (!user) return;
    const { data, error } = await supabase.rpc('economy_add_prestige', { p_amount: amount });
    if (error) {
      set(state => ({
        user: state.user ? {
          ...state.user,
          prestige: (state.user.prestige || 0) + amount,
        } : null,
      }));
      return;
    }
    const prestige = Number((data as { prestige?: number } | null)?.prestige ?? (user.prestige || 0) + amount);
    set(state => ({ user: state.user ? { ...state.user, prestige } : null }));
  }),

  addCoins: (amount: number) => enqueueEconomy(async () => {
    const { user } = get();
    if (!user) return;
    const { data, error } = await supabase.rpc('economy_add_coins', { p_amount: amount });
    if (error) {
      set(state => ({
        user: state.user ? {
          ...state.user,
          coins: (state.user.coins || 0) + amount,
        } : null,
      }));
      return;
    }
    const coins = Number((data as { coins?: number } | null)?.coins ?? (user.coins || 0) + amount);
    set(state => ({ user: state.user ? { ...state.user, coins } : null }));
  }),

  deductCoins: (amount: number) => enqueueEconomy(async () => {
    const { user } = get();
    if (!user) return false;
    const { data, error } = await supabase.rpc('economy_spend_coins', { p_amount: amount });
    if (error) return false;
    const result = data as { ok?: boolean; coins?: number } | null;
    const coins = Number(result?.coins ?? user.coins ?? 0);
    set(state => ({ user: state.user ? { ...state.user, coins } : null }));
    return result?.ok === true;
  }),

  useArenaFight: async () => {
    const { user } = get();
    if (!user) return false;

    const today = new Date().toLocaleDateString();
    let fightsLeft = user.arenaFightsLeft ?? 5;
    let lastReset = user.lastArenaReset || today;

    if (lastReset !== today) {
      fightsLeft = 5;
      lastReset = today;
    }

    if (fightsLeft > 0) {
      await get().updateProfile({
        arenaFightsLeft: fightsLeft - 1,
        lastArenaReset: lastReset
      });
      return true;
    }
    return false;
  },

  saveGamification: async (next) => {
    const { user } = get();
    if (!user) return;
    const normalized = normalizeGamification(next);
    set({ gamification: normalized });
    await saveUserMeta(user.id, { gamification: normalized });
  },

  claimQuest: async (questId) => {
    const { user, gamification, workoutLogs } = get();
    if (!user) return null;

    const statuses = getWeekQuestStatus(
      gamification.quests.weekStart,
      workoutLogs,
      gamification.quests.claimed,
      user.streak
    );
    const status = statuses.find(entry => entry.quest.id === questId);
    if (!status?.claimable) return null;

    const next = withQuestClaim(gamification, questId);
    set({ gamification: next });
    await saveUserMeta(user.id, { gamification: next });

    await get().addCoins(status.quest.coins);
    const trained = getTrainedMuscles(getWeekLogs(workoutLogs, gamification.quests.weekStart));
    await get().gainExp(trained.length ? trained : INITIAL_MUSCLES, status.quest.xp);

    return { xp: status.quest.xp, coins: status.quest.coins };
  },

  claimWeeklyChest: async () => {
    const { user, gamification, workoutLogs } = get();
    if (!user) return null;

    const statuses = getWeekQuestStatus(
      gamification.quests.weekStart,
      workoutLogs,
      gamification.quests.claimed,
      user.streak
    );
    if (!isWeeklyChestReady(statuses, gamification.quests.claimed)) return null;

    const item = generateRandomItem('Epic');
    await get().lootItem(item);
    const next = withQuestClaim(gamification, WEEKLY_CHEST_ID);
    set({ gamification: next });
    await saveUserMeta(user.id, { gamification: next });
    return item;
  },

  claimSeasonRewards: async () => {
    const { user, gamification, workoutLogs } = get();
    if (!user) return null;

    const season = getSeasonState(workoutLogs, gamification.season);
    const levels = season.claimable;
    if (levels.length === 0) return null;

    try {
      let coins = 0;
      const items: Item[] = [];
      for (const level of levels) {
        const remote = await claimSeasonReward(level);
        if (!remote || remote.alreadyClaimed) continue;
        coins += remote.coins;
        if (remote.chest) {
          const item = generateRandomItem(remote.chest);
          await get().lootItem(item);
          items.push(item);
        }
      }

      const next = withSeasonClaim(gamification, levels);
      set({ gamification: next });
      await saveUserMeta(user.id, { gamification: next });
      await get().loadUserData(user.id);
      return { coins, items, levels };
    } catch {
      // Offline or older project without the RPC: keep the local fallback.
      let coins = 0;
      const items: Item[] = [];
      for (const level of levels) {
        const reward = getSeasonReward(level);
        coins += reward.coins;
        if (reward.chest) {
          const item = generateRandomItem(reward.chest);
          await get().lootItem(item);
          items.push(item);
        }
      }
      if (coins > 0) await get().addCoins(coins);
      const next = withSeasonClaim(gamification, levels);
      set({ gamification: next });
      await saveUserMeta(user.id, { gamification: next });
      return { coins, items, levels };
    }
  },

  claimDailyBonus: async () => {
    const { user, gamification } = get();
    if (!user) return null;

    try {
      const remote = await claimDailyReward();
      if (!remote || remote.alreadyClaimed) return null;
      const today = new Date().toISOString().split('T')[0];
      const item = remote.day === 7 ? generateRandomItem('Rare') : null;
      if (item) await get().lootItem(item);

      const next = {
        ...gamification,
        daily: {
          lastClaimDate: today,
          cycleDay: Math.max(0, Math.min(6, remote.day - 1)),
          shields: Math.min(2, gamification.daily.shields + remote.shield),
        },
      };
      set({ gamification: next });
      await saveUserMeta(user.id, { gamification: next });
      await get().loadUserData(user.id);

      return {
        day: remote.day,
        coins: remote.coins,
        xp: remote.xp,
        shield: remote.shield,
        item,
      };
    } catch {
      // Offline fallback uses the local calendar.
      const reward = getDailyClaim(gamification.daily);
      const nextDaily = nextDailyState(gamification.daily);
      if (!reward || !nextDaily) return null;

      const item = reward.chest ? generateRandomItem(reward.chest) : null;
      if (item) await get().lootItem(item);

      const next = { ...gamification, daily: nextDaily };
      set({ gamification: next });
      await saveUserMeta(user.id, { gamification: next });

      if (reward.coins > 0) await get().addCoins(reward.coins);
      if (reward.xp > 0) {
        const muscle = INITIAL_MUSCLES[new Date().getDate() % INITIAL_MUSCLES.length];
        await get().gainExp([muscle], reward.xp);
      }

      return {
        day: reward.day,
        coins: reward.coins,
        xp: reward.xp,
        shield: reward.shield,
        item,
      };
    }
  },

  buyStreakShield: async () => {
    const { user, gamification } = get();
    if (!user) return false;
    if (gamification.daily.shields >= 2) return false;

    const paid = await get().deductCoins(DAILY_SHIELD_PRICE);
    if (!paid) return false;

    const next = withShieldBought(gamification);
    set({ gamification: next });
    await saveUserMeta(user.id, { gamification: next });
    return true;
  },

  createChallenge: async (friend, target) => {
    const { user } = get();
    if (!user) return false;
    const trimmed = friend.trim();
    if (!trimmed) return false;

    const next: GamificationState = {
      ...get().gamification,
      challenge: {
        weekStart: weekStartKey(),
        friend: trimmed.slice(0, 40),
        target: Math.min(7, Math.max(1, Math.round(target))),
        claimed: false,
      },
    };
    set({ gamification: next });
    await saveUserMeta(user.id, { gamification: next });
    return true;
  },

  claimChallenge: async () => {
    const { user, gamification, workoutLogs } = get();
    if (!user || !gamification.challenge || gamification.challenge.claimed) return null;

    const { challenge } = gamification;
    const progress = getChallengeProgress(workoutLogs, challenge.weekStart);
    if (progress < challenge.target) return null;

    const next: GamificationState = {
      ...gamification,
      challenge: { ...challenge, claimed: true },
    };
    set({ gamification: next });
    await saveUserMeta(user.id, { gamification: next });

    await get().addCoins(CHALLENGE_COINS_REWARD);
    const trained = getTrainedMuscles(getWeekLogs(workoutLogs, challenge.weekStart));
    await get().gainExp(trained.length ? trained : INITIAL_MUSCLES, CHALLENGE_XP_REWARD);

    return { coins: CHALLENGE_COINS_REWARD, xp: CHALLENGE_XP_REWARD };
  },

  setPlayerTitle: async (achievementId) => {
    const { user, gamification } = get();
    if (!user) return;

    if (achievementId !== null) {
      if (!(user.achievements || []).includes(achievementId)) return;
      if (!getAchievement(achievementId)?.title) return;
    }

    const next = { ...gamification, title: achievementId };
    set({ gamification: next });
    await saveUserMeta(user.id, { gamification: next });
  },

  syncAchievements: async () => {
    const { user, workoutLogs, gamification } = get();
    if (!user) return [];

    const season = getSeasonState(workoutLogs, gamification.season);
    const context = buildAchievementContext({
      workoutLogs,
      streak: user.streak,
      seasonLevel: season.level,
    });
    const earned = evaluateAchievements(context, user.achievements || []);
    for (const id of earned) {
      await get().awardAchievement(id);
    }
    return earned;
  },

  loadDuels: async () => {
    if (!get().user) return;
    set({ duelsLoading: true });
    try {
      const duels = await fetchDuels();
      set({ duels, duelsLoading: false });
    } catch {
      set({ duels: [], duelsLoading: false });
    }
  },

  sendDuel: async (friend, target) => {
    const result = await sendDuelRpc(friend, target);
    if (result.error) return { ok: false, error: result.error };
    await get().loadDuels();
    return { ok: true };
  },

  respondDuel: async (duelId, accept) => {
    const result = await respondDuelRpc(duelId, accept);
    if (result.error) return { ok: false, error: result.error };
    await get().loadDuels();
    return { ok: true };
  },

  claimDuel: async (duelId) => {
    const result = await claimDuelRpc(duelId);
    if (result.error) return { ok: false, error: result.error };
    const current = get().user;
    if (current) await get().loadUserData(current.id);
    else await get().loadDuels();
    return { ok: true };
  }
}));
