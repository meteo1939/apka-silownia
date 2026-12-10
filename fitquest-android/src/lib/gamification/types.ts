export type ItemRarity = 'Common' | 'Rare' | 'Epic' | 'Legendary';
export type EquipmentSlot = 'weapon' | 'armor' | 'accessory';

export interface GamificationQuestState {
  /** Poniedziałek tygodnia, którego dotyczą wyzwania (YYYY-MM-DD). */
  weekStart: string;
  /** Identyfikatory odebranych wyzwań; `__weekly__` oznacza skrzynię tygodnia. */
  claimed: string[];
}

export interface GamificationSeasonState {
  /** Identyfikator sezonu w formacie YYYY-MM. */
  seasonId: string;
  /** Numery poziomów, których nagrody zostały już odebrane. */
  claimed: number[];
}

export interface GamificationDailyState {
  /** Data ostatniego odebrania bonusu (YYYY-MM-DD). */
  lastClaimDate: string | null;
  /** Indeks (0-6) ostatnio odebranej nagrody w cyklu. */
  cycleDay: number;
  /** Liczba tarcz serii (0-2). */
  shields: number;
}

export interface GamificationChallengeState {
  weekStart: string;
  friend: string;
  target: number;
  claimed: boolean;
}

export interface GamificationState {
  version: 1;
  quests: GamificationQuestState;
  season: GamificationSeasonState;
  daily: GamificationDailyState;
  challenge: GamificationChallengeState | null;
  /** Identyfikator osiągnięcia użyty jako tytuł przy nicku. */
  title: string | null;
}
