export type WeeklyPlan = (string | null)[];

const key = (userId: string) => `fitquest_weekly_plan_${userId}`;

export const emptyWeeklyPlan = (): WeeklyPlan => Array.from({ length: 7 }, () => null);

export const normalizeWeeklyPlan = (value: unknown): WeeklyPlan => {
  const base = emptyWeeklyPlan();
  if (!Array.isArray(value)) return base;
  return base.map((_, index) => {
    const entry = value[index];
    return typeof entry === 'string' && entry.length > 0 ? entry : null;
  });
};

export const loadWeeklyPlan = (userId: string): WeeklyPlan => {
  try {
    const raw = localStorage.getItem(key(userId));
    return normalizeWeeklyPlan(raw ? JSON.parse(raw) : null);
  } catch {
    return emptyWeeklyPlan();
  }
};

export const saveWeeklyPlan = (userId: string, plan: WeeklyPlan): void => {
  try {
    localStorage.setItem(key(userId), JSON.stringify(normalizeWeeklyPlan(plan)));
  } catch {
    // The plan stays in memory for this session.
  }
};

/** Indeks dnia tygodnia: poniedziałek = 0, niedziela = 6. */
export const todayPlanIndex = (now: Date = new Date()): number => (now.getDay() + 6) % 7;

export const weekdayLabels = {
  pl: ['Pon', 'Wt', 'Śr', 'Czw', 'Pt', 'Sob', 'Nd'],
  en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
};
