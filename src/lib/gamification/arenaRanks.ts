export interface ArenaDivision {
  id: string;
  name: { pl: string; en: string };
  min: number;
  color: string;
}

export const ARENA_DIVISIONS: ArenaDivision[] = [
  { id: 'bronze', min: 0, color: '#c98b5e', name: { pl: 'Brąz', en: 'Bronze' } },
  { id: 'silver', min: 800, color: '#c9d1d9', name: { pl: 'Srebro', en: 'Silver' } },
  { id: 'gold', min: 2000, color: '#e6c85c', name: { pl: 'Złoto', en: 'Gold' } },
  { id: 'platinum', min: 4000, color: '#8fd6ff', name: { pl: 'Platyna', en: 'Platinum' } },
  { id: 'diamond', min: 7000, color: '#a9b6ff', name: { pl: 'Diament', en: 'Diamond' } },
  { id: 'master', min: 11_000, color: '#d4ff3f', name: { pl: 'Mistrz', en: 'Master' } },
];

export interface DivisionProgress {
  division: ArenaDivision;
  next: ArenaDivision | null;
  progress: number;
  pointsIntoDivision: number;
  pointsToNext: number;
}

export const getArenaDivision = (prestige: number): ArenaDivision => {
  const value = Number.isFinite(prestige) ? Math.max(0, prestige) : 0;
  for (let index = ARENA_DIVISIONS.length - 1; index >= 0; index -= 1) {
    if (value >= ARENA_DIVISIONS[index].min) return ARENA_DIVISIONS[index];
  }
  return ARENA_DIVISIONS[0];
};

export const getDivisionProgress = (prestige: number): DivisionProgress => {
  const value = Number.isFinite(prestige) ? Math.max(0, prestige) : 0;
  const division = getArenaDivision(value);
  const next = ARENA_DIVISIONS.find(candidate => candidate.min > value) ?? null;
  const pointsIntoDivision = value - division.min;
  const pointsToNext = next ? next.min - value : 0;
  const progress = next
    ? Math.min(100, Math.round((pointsIntoDivision / (next.min - division.min)) * 100))
    : 100;

  return { division, next, progress, pointsIntoDivision, pointsToNext };
};
