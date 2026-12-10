import {
  MUSCLE_LABELS,
  type CoachContext,
  type CoachInsight,
  type CoachLocale,
  type CoachMuscle,
} from './types';

const t = (locale: CoachLocale, pl: string, en: string): string => (
  locale === 'en' ? en : pl
);

const number = (value: number, locale: CoachLocale): string => (
  new Intl.NumberFormat(locale === 'pl' ? 'pl-PL' : 'en-GB', {
    maximumFractionDigits: 0,
  }).format(value)
);

const decimal = (value: number, locale: CoachLocale): string => (
  new Intl.NumberFormat(locale === 'pl' ? 'pl-PL' : 'en-GB', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value)
);

const signedDecimal = (value: number, locale: CoachLocale): string => (
  `${value > 0 ? '+' : ''}${decimal(value, locale)}`
);

const plural = (
  count: number,
  locale: CoachLocale,
  forms: { pl: [string, string, string]; en: [string, string] }
): string => {
  if (locale === 'en') return count === 1 ? forms.en[0] : forms.en[1];
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (count === 1) return forms.pl[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms.pl[1];
  return forms.pl[2];
};

const muscleLabel = (muscle: CoachMuscle, locale: CoachLocale): string => (
  MUSCLE_LABELS[muscle][locale]
);

const biggest = (context: CoachContext): { muscle: CoachMuscle; sets: number } => {
  const entries = Object.entries(context.muscleSets) as [CoachMuscle, number][];
  return entries.reduce(
    (best, [muscle, sets]) => (sets > best.sets ? { muscle, sets } : best),
    { muscle: 'Chest' as CoachMuscle, sets: 0 }
  );
};

const weakest = (context: CoachContext): { muscle: CoachMuscle; sets: number } => {
  const entries = Object.entries(context.muscleSets) as [CoachMuscle, number][];
  return entries.reduce((worst, [muscle, sets]) => {
    if (sets !== worst.sets) return sets < worst.sets ? { muscle, sets } : worst;
    const days = context.daysSinceMuscle[muscle] ?? 99;
    const worstDays = context.daysSinceMuscle[worst.muscle] ?? 99;
    return days > worstDays ? { muscle, sets } : worst;
  }, { muscle: 'Legs' as CoachMuscle, sets: Number.POSITIVE_INFINITY });
};

const headline = (context: CoachContext): string => {
  const { locale } = context;
  if (context.workoutsThisWeek === 0) {
    return t(locale, 'Nowy tydzień — czas zacząć', 'A new week — time to start');
  }
  if (context.workoutsThisWeek >= context.daysPerWeek) {
    return t(locale, 'Tydzień domknięty', 'Week complete');
  }
  if (context.totalSets > 0) {
    return t(locale, 'Dobry rytm — jest co dopracować', 'Good rhythm — a few things to polish');
  }
  return t(locale, 'Tydzień w budowie', 'Week in progress');
};

const summary = (context: CoachContext): string => {
  const { locale } = context;
  const parts: string[] = [];

  if (context.workoutsThisWeek === 0) {
    parts.push(t(
      locale,
      'W tym tygodniu nie ma jeszcze ukończonego treningu.',
      'There is no completed workout this week yet.'
    ));
  } else {
    const workoutWord = plural(context.workoutsThisWeek, locale, {
      pl: ['trening', 'treningi', 'treningów'],
      en: ['workout', 'workouts'],
    });
    const setWord = plural(context.totalSets, locale, {
      pl: ['seria', 'serie', 'serii'],
      en: ['set', 'sets'],
    });
    parts.push(t(
      locale,
      `${context.workoutsThisWeek} ${workoutWord}, ${number(context.totalVolume, locale)} kg objętości, ${context.totalSets} ${setWord}.`,
      `${context.workoutsThisWeek} ${workoutWord}, ${number(context.totalVolume, locale)} kg volume, ${context.totalSets} ${setWord}.`
    ));
  }

  const strongest = biggest(context);
  const weakestMuscle = weakest(context);
  if (strongest.sets > 0) {
    parts.push(t(
      locale,
      `Najwięcej serii: ${muscleLabel(strongest.muscle, locale)} (${strongest.sets}), najmniej: ${muscleLabel(weakestMuscle.muscle, locale)} (${weakestMuscle.sets}).`,
      `Most sets: ${muscleLabel(strongest.muscle, locale)} (${strongest.sets}), fewest: ${muscleLabel(weakestMuscle.muscle, locale)} (${weakestMuscle.sets}).`
    ));
  }

  const weight = `${decimal(context.weightKg, locale)} kg`;
  if (context.weightChange7d === null) {
    parts.push(t(locale, `Waga: ${weight} (brak starszego pomiaru).`, `Weight: ${weight} (no older measurement).`));
  } else {
    parts.push(t(
      locale,
      `Waga: ${weight} (${signedDecimal(context.weightChange7d, locale)} kg/tydz.).`,
      `Weight: ${weight} (${signedDecimal(context.weightChange7d, locale)} kg/week).`
    ));
  }

  parts.push(t(
    locale,
    `Białko dziś: ${number(context.todayProtein, locale)}/${number(context.targetProtein, locale)} g.`,
    `Protein today: ${number(context.todayProtein, locale)}/${number(context.targetProtein, locale)} g.`
  ));

  return parts.join(' ');
};

const actions = (context: CoachContext): string[] => {
  const { locale } = context;
  const result: string[] = [];
  const strongest = biggest(context);
  const weakestMuscle = weakest(context);
  const daysSinceWeakest = context.daysSinceMuscle[weakestMuscle.muscle];

  if (context.workoutsThisWeek === 0) {
    result.push(t(
      locale,
      'Zrób pierwszy trening w tym tygodniu — zacznij od całego ciała i 3 serii na partię.',
      'Do the first workout this week — start with full body and 3 sets per muscle group.'
    ));
    if (context.lastWorkoutDaysAgo !== null && context.lastWorkoutDaysAgo >= 5) {
      result.push(t(
        locale,
        `Ostatni trening był ${context.lastWorkoutDaysAgo} dni temu — wróć spokojnie, bez dokładania ciężaru.`,
        `Your last workout was ${context.lastWorkoutDaysAgo} days ago — ease back in without adding weight.`
      ));
    }
  } else if (context.workoutsThisWeek < context.daysPerWeek) {
    const missing = context.daysPerWeek - context.workoutsThisWeek;
    result.push(t(
      locale,
      `Zaplanuj jeszcze ${missing} ${plural(missing, locale, { pl: ['trening', 'treningi', 'treningów'], en: ['workout', 'workouts'] })} — najlepiej w ciągu 48 godzin.`,
      `Plan ${missing} more ${plural(missing, locale, { pl: ['trening', 'treningi', 'treningów'], en: ['workout', 'workouts'] })} — ideally within 48 hours.`
    ));
  }

  if (
    strongest.sets > 0 &&
    (weakestMuscle.sets === 0 || weakestMuscle.sets < strongest.sets * 0.6)
  ) {
    result.push(t(
      locale,
      `Dodaj 2–3 serie ${muscleLabel(weakestMuscle.muscle, locale)} — masz ${weakestMuscle.sets} serii vs ${strongest.sets} na ${muscleLabel(strongest.muscle, locale)}.`,
      `Add 2–3 sets for ${muscleLabel(weakestMuscle.muscle, locale)} — you have ${weakestMuscle.sets} sets vs ${strongest.sets} for ${muscleLabel(strongest.muscle, locale)}.`
    ));
  } else if (typeof daysSinceWeakest === 'number' && daysSinceWeakest > 7) {
    result.push(t(
      locale,
      `${muscleLabel(weakestMuscle.muscle, locale)} nie było trenowane od ${daysSinceWeakest} dni — wróć do tej partii.`,
      `${muscleLabel(weakestMuscle.muscle, locale)} has not been trained for ${daysSinceWeakest} days — bring it back.`
    ));
  }

  const proteinGap = context.targetProtein - context.todayProtein;
  if (context.targetProtein > 0 && proteinGap > context.targetProtein * 0.2) {
    result.push(t(
      locale,
      `Dobij białko: ${context.todayProtein}/${context.targetProtein} g — brakuje ${proteinGap} g.`,
      `Close the protein gap: ${context.todayProtein}/${context.targetProtein} g — ${proteinGap} g short.`
    ));
  }

  if (context.weightChange7d !== null) {
    if (context.goal === 'cut' && context.weightChange7d > -0.15) {
      result.push(t(
        locale,
        `Waga stoi (${signedDecimal(context.weightChange7d, locale)} kg/tydz.) — dodaj 1–2 tys. kroków lub odejmij 100–150 kcal.`,
        `Weight is flat (${signedDecimal(context.weightChange7d, locale)} kg/week) — add 1–2k steps or cut 100–150 kcal.`
      ));
    } else if (context.goal === 'mass' && context.weightChange7d < 0.1) {
      result.push(t(
        locale,
        `Waga nie rośnie (${signedDecimal(context.weightChange7d, locale)} kg/tydz.) — dodaj 150–200 kcal i sprawdź sen.`,
        `Weight is not rising (${signedDecimal(context.weightChange7d, locale)} kg/week) — add 150–200 kcal and check sleep.`
      ));
    } else if (context.goal === 'maintain' && Math.abs(context.weightChange7d) > 0.5) {
      result.push(t(
        locale,
        `Waga zmienia się o ${signedDecimal(context.weightChange7d, locale)} kg/tydz. — wyrównaj kalorie, żeby utrzymać formę.`,
        `Weight is changing by ${signedDecimal(context.weightChange7d, locale)} kg/week — balance calories to maintain.`
      ));
    }
  }

  if (result.length < 3 && context.prCount7d > 0) {
    result.push(t(
      locale,
      `Masz ${context.prCount7d} ${plural(context.prCount7d, locale, { pl: ['nowy rekord', 'nowe rekordy', 'nowych rekordów'], en: ['new PR', 'new PRs'] })} — utrzymaj progresję bez dokładania serii.`,
      `You hit ${context.prCount7d} ${plural(context.prCount7d, locale, { pl: ['nowy rekord', 'nowe rekordy', 'nowych rekordów'], en: ['new PR', 'new PRs'] })} — keep progressing without adding sets.`
    ));
  }

  if (result.length === 0) {
    result.push(t(
      locale,
      'Utrzymaj obecny plan — objętość i balans partii są w normie. Skup się na powtarzalności.',
      'Keep the current plan — volume and muscle balance look fine. Focus on consistency.'
    ));
  }

  if (result.length < 3 && context.streak >= 7) {
    result.push(t(
      locale,
      `Seria ${context.streak} dni — zaplanuj jeden dzień regeneracji zamiast dokładać trening.`,
      `${context.streak}-day streak — schedule one recovery day instead of adding a workout.`
    ));
  }

  return result.slice(0, 3);
};

export const buildWeeklyReview = (context: CoachContext): CoachInsight => ({
  headline: headline(context),
  summary: summary(context),
  actions: actions(context),
  warning: t(
    context.locale,
    'To nie jest porada medyczna. Przy bólu, zawrotach głowy lub chorobie przerwij trening i skonsultuj się ze specjalistą.',
    'This is not medical advice. If you feel pain, dizziness or illness, stop training and consult a professional.'
  ),
  source: 'rules',
  generatedAt: new Date().toISOString(),
});
