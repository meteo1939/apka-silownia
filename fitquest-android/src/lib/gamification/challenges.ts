import type { WorkoutLog } from '../workoutStorage';
import { getWeekLogs } from './quests';

export const CHALLENGE_TARGETS = [3, 4, 5] as const;
export type ChallengeTarget = typeof CHALLENGE_TARGETS[number];

export const CHALLENGE_COINS_REWARD = 120;
export const CHALLENGE_XP_REWARD = 120;

export const getChallengeProgress = (logs: WorkoutLog[], weekStart: string): number =>
  getWeekLogs(logs, weekStart).length;

export const challengeShareText = (
  username: string,
  friend: string,
  target: number,
  locale: 'pl' | 'en'
): string => (
  locale === 'en'
    ? `${username} challenges you in FitQuest: ${target} workouts this week. Do you accept, ${friend}?`
    : `${username} wyzywa Cię w FitQuest: ${target} treningi w tym tygodniu. Przyjmujesz, ${friend}?`
);
