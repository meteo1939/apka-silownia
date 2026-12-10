import type { EquipmentSlot, ItemRarity } from './types';

export interface EquippedItemLike {
  rarity: ItemRarity;
}

export type EquippedLike = Partial<Record<EquipmentSlot, EquippedItemLike | null>>;

export interface EquipmentBonus {
  /** Procentowy bonus do EXP z treningu (0-15). */
  xpPercent: number;
  /** Bazowa szansa na łup (30%) powiększona o bonus ekwipunku. */
  lootChancePercent: number;
  /** Szansa, że łup będzie co najmniej rzadki (0-3). */
  rareLootChance: number;
}

const XP_BY_RARITY: Record<ItemRarity, number> = {
  Common: 1,
  Rare: 2,
  Epic: 3,
  Legendary: 5,
};

export const MAX_EQUIPMENT_XP_BONUS = 15;

export const getEquipmentBonus = (equipped: EquippedLike | undefined): EquipmentBonus => {
  const items = equipped
    ? [equipped.weapon, equipped.armor, equipped.accessory].filter(Boolean) as EquippedItemLike[]
    : [];

  const rawXp = items.reduce((sum, item) => sum + (XP_BY_RARITY[item.rarity] ?? 0), 0);
  const rareLootChance = items.filter(item => item.rarity === 'Epic' || item.rarity === 'Legendary').length;

  return {
    xpPercent: Math.min(MAX_EQUIPMENT_XP_BONUS, rawXp),
    lootChancePercent: 30 + rareLootChance,
    rareLootChance,
  };
};

export interface LootRoll {
  hit: boolean;
  forcedRarity?: ItemRarity;
}

/**
 * Rzut na łup po treningu. Ekwipunek zwiększa szansę na łup oraz szansę,
 * że będzie on co najmniej rzadki — nigdy nie gwarantuje konkretnego itemu.
 */
export const rollWorkoutLoot = (
  bonus: EquipmentBonus,
  random: () => number = Math.random
): LootRoll => {
  if (random() * 100 >= bonus.lootChancePercent) return { hit: false };
  if (bonus.rareLootChance > 0 && random() < bonus.rareLootChance / 100) {
    return { hit: true, forcedRarity: 'Rare' };
  }
  return { hit: true };
};
