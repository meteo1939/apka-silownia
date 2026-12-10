import { describe, expect, it } from 'vitest';
import type { WorkoutLog } from '../workoutStorage';
import {
  createDefaultGamification,
  normalizeGamification,
  weekStartKey,
  withShieldBought,
  withShieldSpent,
} from './gamification';
import {
  SUGGESTED_PLAN_ID,
  WEEKLY_CHEST_ID,
  getQuestProgress,
  getWeekQuestStatus,
  getWeeklyQuests,
  isWeeklyChestReady,
} from './quests';
import { getSeasonLevel, getSeasonReward, getSeasonState, getSeasonXp } from './season';
import { DAILY_REWARDS, getDailyClaim, getDailyState, nextDailyState } from './daily';
import { getArenaDivision, getArenaDivisionById, getArenaDivisionName, getArenaDivisionOrder, getDivisionProgress } from './arenaRanks';
import { getEquipmentBonus, rollWorkoutLoot } from './equipmentBonuses';
import { buildAchievementContext, evaluateAchievements } from './achievements';
import { getChallengeProgress } from './challenges';

const workout = (overrides: Partial<WorkoutLog> = {}): WorkoutLog => ({
  id: 'w1',
  name: 'Test',
  startedAt: '2026-12-07T09:00:00',
  completedAt: '2026-12-07T10:00:00',
  durationSec: 3600,
  exercises: [{
    id: 'e1',
    name: 'Wyciskanie sztangi leżąc',
    muscle: 'Chest',
    targetReps: 10,
    sets: [
      { id: 's1', weight: 100, reps: 8, completed: true },
      { id: 's2', weight: 100, reps: 8, completed: true },
      { id: 's3', weight: 100, reps: 8, completed: false },
    ],
  }],
  muscles: ['Chest'],
  totalVolume: 1600,
  totalSets: 2,
  expGained: 140,
  prs: [],
  ...overrides,
});

describe('normalizeGamification', () => {
  it('starts a fresh week and season but keeps the title', () => {
    const now = new Date(2026, 11, 10, 12);
    const state = normalizeGamification({
      quests: { weekStart: '2026-11-30', claimed: ['workouts3'] },
      season: { seasonId: '2026-11', claimed: [1, 2] },
      daily: { lastClaimDate: '2026-12-09', cycleDay: 3, shields: 5 },
      challenge: { weekStart: '2026-11-30', friend: 'Anna', target: 4, claimed: false },
      title: 'Heavy Lifter',
    }, now);

    expect(state.quests.weekStart).toBe(weekStartKey(now));
    expect(state.quests.claimed).toEqual([]);
    expect(state.season.seasonId).toBe('2026-12');
    expect(state.season.claimed).toEqual([]);
    expect(state.daily.shields).toBe(2);
    expect(state.daily.cycleDay).toBe(3);
    expect(state.challenge).toBeNull();
    expect(state.title).toBe('Heavy Lifter');
  });

  it('keeps claims within the current week and season', () => {
    const now = new Date(2026, 11, 10, 12);
    const week = weekStartKey(now);
    const state = normalizeGamification({
      quests: { weekStart: week, claimed: ['workouts3'] },
      season: { seasonId: '2026-12', claimed: [1, 1, 2, 99] },
    }, now);

    expect(state.quests.claimed).toEqual(['workouts3']);
    expect(state.season.claimed).toEqual([1, 2]);
  });
});

describe('weekly quests', () => {
  it('returns three deterministic quests per week', () => {
    const first = getWeeklyQuests('2026-12-07');
    const second = getWeeklyQuests('2026-12-07');
    expect(first).toHaveLength(3);
    expect(first.map(quest => quest.id)).toEqual(second.map(quest => quest.id));
    expect(new Set(first.map(quest => quest.id)).size).toBe(3);
  });

  it('moves progress from completed sets only', () => {
    const logs = [workout(), workout({ id: 'w2' })];
    expect(getQuestProgress({ ...getWeeklyQuests('2026-12-07')[0], metric: 'sets', target: 4 }, logs, 0)).toBe(4);
    expect(getQuestProgress({ ...getWeeklyQuests('2026-12-07')[0], metric: 'volume', target: 3200 }, logs, 0)).toBe(3200);
  });

  it('marks quests claimable only after reaching the target', () => {
    const quests = getWeeklyQuests('2026-12-07');
    const logs = [workout()];
    const statuses = getWeekQuestStatus('2026-12-07', logs, [], 1);
    expect(statuses).toHaveLength(quests.length);
    expect(statuses.every(status => status.progress <= status.quest.target)).toBe(true);
  });

  it('counts only completed suggested-plan workouts for plan quests', () => {
    const completedPlan = (id: string): WorkoutLog => {
      const base = workout({ id, planId: SUGGESTED_PLAN_ID });
      return {
        ...base,
        exercises: base.exercises.map(exercise => ({
          ...exercise,
          sets: exercise.sets.map(set => ({ ...set, completed: true })),
        })),
      };
    };
    const logs = [
      completedPlan('w1'),
      completedPlan('w2'),
      workout({ id: 'w3', planId: SUGGESTED_PLAN_ID }),
      workout({ id: 'w4', planId: 'ppl' }),
    ];
    const quest = { ...getWeeklyQuests('2026-12-07')[0], metric: 'planWorkouts' as const, target: 2 };
    expect(getQuestProgress(quest, logs, 0)).toBe(2);
  });

  it('unlocks the weekly chest only after all quests are done', () => {
    const quests = getWeeklyQuests('2026-12-07');
    const statuses = quests.map(quest => ({
      quest,
      progress: quest.target,
      done: true,
      claimed: false,
      claimable: true,
    }));
    expect(isWeeklyChestReady(statuses, [])).toBe(true);
    expect(isWeeklyChestReady(statuses, [quests[0].id])).toBe(true);
    expect(isWeeklyChestReady(statuses, [WEEKLY_CHEST_ID])).toBe(false);
    expect(isWeeklyChestReady(statuses.slice(0, 2), [])).toBe(false);
  });
});

describe('season', () => {
  it('derives level and XP from workouts in the season month', () => {
    const logs = [
      workout({ id: 'a', completedAt: '2026-12-07T10:00:00', expGained: 500 }),
      workout({ id: 'b', completedAt: '2026-11-30T10:00:00', expGained: 500 }),
    ];
    expect(getSeasonXp(logs, '2026-12')).toBe(500);
    expect(getSeasonLevel(500)).toBe(2);
    expect(getSeasonLevel(0)).toBe(0);
    expect(getSeasonLevel(100_000)).toBe(30);
  });

  it('offers chests on milestones and a legendary finale', () => {
    expect(getSeasonReward(4).chest).toBeUndefined();
    expect(getSeasonReward(5).chest).toBe('Rare');
    expect(getSeasonReward(30)).toMatchObject({ chest: 'Epic', coins: 500 });
  });

  it('lists only unclaimed levels that were reached', () => {
    const logs = [workout({ expGained: 450 })];
    const state = getSeasonState(logs, { seasonId: '2026-12', claimed: [1] });
    expect(state.level).toBe(2);
    expect(state.claimable).toEqual([2]);
  });
});

describe('daily bonus', () => {
  it('starts at day one and advances with consecutive claims', () => {
    const day1 = createDefaultGamification(new Date(2026, 11, 10, 9)).daily;
    expect(getDailyState(day1, new Date(2026, 11, 10, 9)).nextDayIndex).toBe(0);

    const after = nextDailyState(day1, new Date(2026, 11, 10, 9));
    expect(after).not.toBeNull();
    const day2 = getDailyState(after!, new Date(2026, 11, 11, 9));
    expect(day2.nextDayIndex).toBe(1);
    expect(day2.nextReward).toEqual(DAILY_REWARDS[1]);
  });

  it('blocks a second claim on the same day', () => {
    const state = { lastClaimDate: '2026-12-10', cycleDay: 0, shields: 0 };
    expect(getDailyClaim(state, new Date(2026, 11, 10, 20))).toBeNull();
    expect(nextDailyState(state, new Date(2026, 11, 10, 20))).toBeNull();
  });

  it('resets the cycle after a missed day and grants a shield on day seven', () => {
    const missed = { lastClaimDate: '2026-12-01', cycleDay: 2, shields: 0 };
    expect(getDailyState(missed, new Date(2026, 11, 10, 9)).nextDayIndex).toBe(0);

    const day7 = { lastClaimDate: '2026-12-09', cycleDay: 5, shields: 0 };
    const next = nextDailyState(day7, new Date(2026, 11, 10, 9));
    expect(next?.cycleDay).toBe(6);
    expect(next?.shields).toBe(1);
  });
});

describe('arena divisions', () => {
  it('maps prestige to divisions and progress', () => {
    expect(getArenaDivision(0).id).toBe('bronze');
    expect(getArenaDivision(799).id).toBe('bronze');
    expect(getArenaDivision(800).id).toBe('silver');
    expect(getArenaDivision(11_000).id).toBe('master');
    expect(getDivisionProgress(1400)).toMatchObject({
      division: { id: 'silver' },
      next: { id: 'gold' },
      progress: 50,
    });
    expect(getDivisionProgress(12_000).progress).toBe(100);
  });

  it('resolves arena division metadata by id', () => {
    expect(getArenaDivisionById('master').id).toBe('master');
    expect(getArenaDivisionById('unknown').id).toBe('bronze');
    expect(getArenaDivisionName('silver', 'pl')).toBe('Srebro');
    expect(getArenaDivisionName('silver', 'en')).toBe('Silver');
    expect(getArenaDivisionOrder('bronze')).toBe(0);
    expect(getArenaDivisionOrder('master')).toBe(5);
  });
});

describe('equipment bonuses', () => {
  it('sums XP bonuses and caps them', () => {
    expect(getEquipmentBonus(undefined).xpPercent).toBe(0);
    expect(getEquipmentBonus({
      weapon: { rarity: 'Legendary' },
      armor: { rarity: 'Legendary' },
      accessory: { rarity: 'Legendary' },
    }).xpPercent).toBe(15);
  });

  it('raises loot chance and can force at least a rare item', () => {
    const bonus = getEquipmentBonus({
      weapon: { rarity: 'Epic' },
      armor: null,
      accessory: null,
    });
    expect(bonus.lootChancePercent).toBe(31);
    expect(rollWorkoutLoot(bonus, () => 0).forcedRarity).toBe('Rare');

    let calls = 0;
    const random = () => {
      calls += 1;
      return calls === 1 ? 0 : 1;
    };
    expect(rollWorkoutLoot(bonus, random)).toEqual({ hit: true });
  });
});

describe('achievements', () => {
  it('unlocks basics from logs and streak', () => {
    const context = buildAchievementContext({
      workoutLogs: [workout(), workout({ id: 'w2' }), workout({ id: 'w3' })],
      streak: 7,
      seasonLevel: 3,
      now: new Date(2026, 11, 10),
    });
    const earned = evaluateAchievements(context, []);
    expect(earned).toContain('First Steps');
    expect(earned).toContain('Weekly Warrior');
    expect(earned).toContain('Streak 7');
    expect(earned).not.toContain('Plan Master');
  });

  it('does not repeat awarded achievements', () => {
    const context = buildAchievementContext({
      workoutLogs: [workout()],
      streak: 1,
      seasonLevel: 0,
    });
    expect(evaluateAchievements(context, ['First Steps'])).not.toContain('First Steps');
  });
});

describe('challenges and shields', () => {
  it('counts only workouts from the challenge week', () => {
    const logs = [workout(), workout({ id: 'w2' })];
    expect(getChallengeProgress(logs, '2026-12-07')).toBe(2);
    expect(getChallengeProgress(logs, '2026-11-30')).toBe(0);
  });

  it('spends and buys shields within the cap', () => {
    const state = { ...createDefaultGamification(new Date(2026, 11, 10)), daily: { lastClaimDate: null, cycleDay: 0, shields: 1 } };
    expect(withShieldSpent(state).daily.shields).toBe(0);
    expect(withShieldBought(state).daily.shields).toBe(2);
    expect(withShieldBought(withShieldBought(state)).daily.shields).toBe(2);
  });
});
