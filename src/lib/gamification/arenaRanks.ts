export interface ArenaDivision {
  id: string;
  name: { pl: string; en: string };
  min: number;
  color: string;
}

export const ARENA_DIVISIONS: ArenaDivision[] = [
  { id: 'bronze', min: 0, color: '#a98264', name: { pl: 'Brąz', en: 'Bronze' } },
  { id: 'silver', min: 800, color: '#aab2bc', name: { pl: 'Srebro', en: 'Silver' } },
  { id: 'gold', min: 2000, color: '#c0a878', name: { pl: 'Złoto', en: 'Gold' } },
  { id: 'platinum', min: 4000, color: '#93a7b8', name: { pl: 'Platyna', en: 'Platinum' } },
  { id: 'diamond', min: 7000, color: '#9aa6c0', name: { pl: 'Diament', en: 'Diamond' } },
  { id: 'master', min: 11_000, color: '#c0a878', name: { pl: 'Mistrz', en: 'Master' } },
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

export const getArenaDivisionById = (id: string | null | undefined): ArenaDivision =>
  ARENA_DIVISIONS.find(division => division.id === id) ?? ARENA_DIVISIONS[0];

export const getArenaDivisionName = (id: string | null | undefined, lang: string): string => {
  const division = getArenaDivisionById(id);
  return division.name[lang === 'en' ? 'en' : 'pl'];
};

export const getArenaDivisionOrder = (id: string | null | undefined): number =>
  Math.max(0, ARENA_DIVISIONS.findIndex(division => division.id === id));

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
