import { supabase } from './supabaseClient';

export type ArenaAction = 'strike' | 'heavy' | 'block' | 'focus';
export type ArenaBattleStatus = 'active' | 'won' | 'lost';
export type ArenaOpponentKind = 'player' | 'bot' | 'boss';
export type ArenaDivisionId = 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond' | 'master';

export interface ArenaRecentResult {
  result: 'won' | 'lost';
  opponent: string;
  at: string | null;
}

export interface ArenaSnapshot {
  userId: string | null;
  name: string;
  namePl: string;
  nameEn: string;
  heroIcon?: string | null;
  heroColor?: string | null;
  titleKey: string | null;
  titlePl: string | null;
  titleEn: string | null;
  division: ArenaDivisionId;
  rating: number;
  power: number;
  mainStat: string;
  hp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number;
  damage: number;
  armor: number;
  dodge: number;
  crit: number;
  kind: ArenaOpponentKind;
  botKey?: string | null;
  difficulty?: 'weaker' | 'balanced' | 'stronger';
  rewardMultiplier: number;
  recent: ArenaRecentResult[];
}

export interface ArenaModifier {
  key: string;
  namePl: string;
  nameEn: string;
  descPl: string;
  descEn: string;
}

export interface ArenaBattleEvent {
  turn: number;
  actor: 'player' | 'enemy' | 'system';
  action: string;
  outcome: string;
  damage: number;
  heal?: number;
  crit?: boolean;
  blocked?: boolean;
  dodge?: boolean;
  counter?: boolean;
  playerHp: number;
  enemyHp: number;
  playerEnergy: number;
  enemyEnergy: number;
  playerGuard?: boolean;
  enemyGuard?: boolean;
  playerFocus?: number;
  enemyFocus?: number;
  rewardCoins?: number;
  rewardPrestige?: number;
  rewardXp?: number;
  ratingDelta?: number;
}

export interface ArenaReward {
  coins: number;
  prestige: number;
  xp: number;
  item: {
    id: string;
    name: string;
    type: string;
    rarity: string;
    statBoost: { stat: string; value: number };
  } | null;
  firstWin: boolean;
  streak: number;
}

export interface ArenaBattle {
  id: string;
  status: ArenaBattleStatus;
  opponentKind: ArenaOpponentKind;
  isBoss: boolean;
  opponent: ArenaSnapshot;
  player: ArenaSnapshot;
  events: ArenaBattleEvent[];
  turn: number;
  playerHp: number;
  playerMaxHp: number;
  playerEnergy: number;
  playerMaxEnergy: number;
  enemyHp: number;
  enemyMaxHp: number;
  enemyEnergy: number;
  enemyMaxEnergy: number;
  playerGuard: boolean;
  enemyGuard: boolean;
  playerFocus: number;
  enemyFocus: number;
  modifier: ArenaModifier;
  reward: ArenaReward;
  ratingBefore: number;
  ratingAfter: number;
  ratingDelta: number;
  createdAt: string;
  finishedAt: string | null;
  canRematch: boolean;
}

export interface ArenaProfileState {
  rating: number;
  division: ArenaDivisionId;
  titleKey: string | null;
  titlePl: string | null;
  titleEn: string | null;
  fightsLeft: number;
  maxFights: number;
  streak: number;
  bestStreak: number;
  weeklyWins: number;
  weeklyLosses: number;
  weeklyBestStreak: number;
  seasonWins: number;
  seasonLosses: number;
  divisionChange: 'promoted' | 'demoted' | null;
  divisionChangedAt: string | null;
  coins: number;
  prestige: number;
}

export interface ArenaSeasonHistory {
  seasonId: string;
  division: ArenaDivisionId;
  rating: number;
  wins: number;
  losses: number;
  rank: number | null;
}

export interface ArenaSeason {
  id: string;
  endsAt: string;
  wins: number;
  losses: number;
  claimable: ArenaSeasonHistory[];
}

export interface ArenaQuest {
  key: 'win3' | 'streak3' | 'play5' | 'boss';
  progress: number;
  target: number;
  claimed: boolean;
  rewardCoins: number;
  rewardXp: number;
  rewardItem: string | null;
}

export interface ArenaShopItem {
  key: string;
  titlePl: string;
  titleEn: string;
  descriptionPl: string;
  descriptionEn: string;
  cost: number;
  minDivision: ArenaDivisionId;
  owned: boolean;
  canAfford: boolean;
  divisionOk: boolean;
}

export interface ArenaLeaderboardEntry {
  rank: number;
  userId: string;
  username: string;
  rating: number;
  division: ArenaDivisionId;
  titleKey: string | null;
  titlePl: string | null;
  titleEn: string | null;
  seasonWins: number;
  seasonLosses: number;
  streak: number;
  isMe: boolean;
}

export interface ArenaState {
  profile: ArenaProfileState;
  snapshot: ArenaSnapshot;
  modifier: ArenaModifier;
  season: ArenaSeason;
  leaderboard: ArenaLeaderboardEntry[];
  quests: ArenaQuest[];
  shop: ArenaShopItem[];
  activeBattle: ArenaBattle | null;
}

export interface ArenaScoutResult {
  players: ArenaSnapshot[];
  boss: ArenaSnapshot | null;
  bossDefeated: boolean;
  modifier: ArenaModifier;
}

export interface ArenaHistoryEntry {
  id: string;
  status: 'won' | 'lost';
  won: boolean;
  opponentName: string;
  opponentKind: ArenaOpponentKind;
  isBoss: boolean;
  modifier: string;
  turn: number;
  rewardCoins: number;
  rewardPrestige: number;
  rewardXp: number;
  rewardItem: ArenaReward['item'];
  ratingDelta: number;
  ratingAfter: number;
  createdAt: string;
  finishedAt: string | null;
}

const rpc = async <T>(name: string, params?: Record<string, unknown>): Promise<T> => {
  const { data, error } = await supabase.rpc(name, params);
  if (error) {
    throw new Error(error.message || error.code || 'arena_error');
  }
  return data as T;
};

export const fetchArenaState = () => rpc<ArenaState>('arena_state');

export const scoutArena = () => rpc<ArenaScoutResult>('arena_scout');

export const fetchArenaFriends = () => rpc<ArenaSnapshot[]>('arena_friend_opponents');

export const startArenaBattle = (params: {
  opponentUser?: string | null;
  botKey?: string | null;
  boss?: boolean;
  requestKey: string;
}) => rpc<ArenaBattle>('arena_start_battle', {
  p_opponent_user: params.opponentUser ?? null,
  p_bot_key: params.botKey ?? null,
  p_boss: params.boss ?? false,
  p_request_key: params.requestKey,
});

export const arenaBattleAction = (battleId: string, action: ArenaAction) =>
  rpc<ArenaBattle>('arena_battle_action', { p_battle_id: battleId, p_action: action });

export const arenaAutoResolve = (battleId: string) =>
  rpc<ArenaBattle>('arena_auto_resolve', { p_battle_id: battleId });

export const arenaSurrender = (battleId: string) =>
  rpc<ArenaBattle>('arena_surrender_battle', { p_battle_id: battleId });

export const fetchArenaBattle = (battleId: string) =>
  rpc<ArenaBattle>('arena_battle_state', { p_battle_id: battleId });

export const rematchArena = (battleId: string) =>
  rpc<ArenaBattle>('arena_rematch', { p_battle_id: battleId });

export const fetchArenaHistory = (limit = 10) =>
  rpc<ArenaHistoryEntry[]>('arena_history', { p_limit: limit });

export const fetchArenaLeaderboard = (division?: ArenaDivisionId) =>
  rpc<ArenaLeaderboardEntry[]>('arena_leaderboard', { p_division: division ?? null });

export const claimArenaQuest = (key: ArenaQuest['key']) =>
  rpc<{ alreadyClaimed: boolean; coins?: number; xp?: number; item?: ArenaReward['item']; quests: ArenaQuest[] }>(
    'arena_claim_quest',
    { p_key: key },
  );

export const buyArenaShopItem = (key: string) =>
  rpc<{ ok: boolean; coins: number; titleKey: string | null; shop: ArenaShopItem[] }>(
    'arena_buy',
    { p_key: key },
  );

export const setArenaTitle = (titleKey: string | null) =>
  rpc<{ ok: boolean; titleKey: string | null }>('arena_set_title', { p_title_key: titleKey });

export const claimArenaSeason = (seasonId: string) =>
  rpc<{ alreadyClaimed: boolean; seasonId: string; division?: ArenaDivisionId; coins?: number; item?: ArenaReward['item'] }>(
    'arena_claim_season',
    { p_season_id: seasonId },
  );
