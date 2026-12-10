import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Apple, ChevronRight, Droplets, Dumbbell, Flame } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useTranslation } from '../lib/translations';
import { getConsumedMacros, getDietTargets } from '../lib/diet/targets';

const todayKey = () => new Date().toISOString().slice(0, 10);

const readWater = (userId: string): number => {
  try {
    const value = Number(localStorage.getItem(`fitquest_water_${userId}_${todayKey()}`) ?? 0);
    return Number.isFinite(value) ? Math.max(0, value) : 0;
  } catch {
    return 0;
  }
};

const pct = (value: number, target: number) => Math.min(100, Math.round((value / Math.max(1, target)) * 100));

export const TodayOverview = ({ className = '' }: { className?: string }) => {
  const { lang } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore(state => state.user);
  const onboarding = useAuthStore(state => state.onboarding);
  const workoutLogs = useAuthStore(state => state.workoutLogs);

  const summary = useMemo(() => {
    if (!user) return null;
    const targets = getDietTargets(user.weight, user.height, onboarding);
    const consumed = user.consumedCalories || 0;
    const macros = getConsumedMacros(user.meals ?? []);
    const water = readWater(user.id);
    const waterGoal = Math.max(1750, Math.min(3500, Math.round((Math.max(55, user.weight || 70) * 35) / 250) * 250));
    const today = new Date().toDateString();
    const todayWorkouts = workoutLogs.filter(log => new Date(log.completedAt).toDateString() === today).length;
    return { targets, consumed, macros, water, waterGoal, todayWorkouts };
  }, [user, onboarding, workoutLogs]);

  if (!user || !summary) return null;

  const calorieRemaining = Math.max(0, summary.targets.calories - summary.consumed);

  return (
    <section className={`today-overview ${className}`} aria-labelledby="today-overview-title">
      <div className="today-overview-head">
        <div>
          <span className="eyebrow">{lang === 'pl' ? 'Skrót dnia' : 'Today at a glance'}</span>
          <h2 id="today-overview-title">{lang === 'pl' ? 'Najważniejsze liczby' : 'Your key numbers'}</h2>
        </div>
        <span className="today-date">{new Date().toLocaleDateString(lang === 'en' ? 'en-GB' : 'pl-PL', { weekday: 'long', day: 'numeric', month: 'short' })}</span>
      </div>
      <div className="today-grid">
        <button type="button" className="today-tile" onClick={() => navigate('/calories')}>
          <span className="today-icon is-calories"><Apple size={16} /></span>
          <div className="today-tile-main">
            <span>{lang === 'pl' ? 'Kalorie' : 'Calories'}</span>
            <strong>{calorieRemaining} <small>kcal</small></strong>
            <div className="today-bar"><span style={{ width: `${pct(summary.consumed, summary.targets.calories)}%` }} /></div>
            <em>{summary.consumed} / {summary.targets.calories}</em>
          </div>
          <ChevronRight size={14} />
        </button>

        <button type="button" className="today-tile" onClick={() => navigate('/calories')}>
          <span className="today-icon is-water"><Droplets size={16} /></span>
          <div className="today-tile-main">
            <span>{lang === 'pl' ? 'Woda' : 'Water'}</span>
            <strong>{summary.water} <small>ml</small></strong>
            <div className="today-bar is-water"><span style={{ width: `${pct(summary.water, summary.waterGoal)}%` }} /></div>
            <em>{lang === 'pl' ? `cel ${summary.waterGoal} ml` : `goal ${summary.waterGoal} ml`}</em>
          </div>
          <ChevronRight size={14} />
        </button>

        <button type="button" className="today-tile" onClick={() => navigate('/workout')}>
          <span className="today-icon is-workout"><Dumbbell size={16} /></span>
          <div className="today-tile-main">
            <span>{lang === 'pl' ? 'Trening' : 'Workout'}</span>
            <strong>{summary.todayWorkouts} <small>{lang === 'pl' ? 'dziś' : 'today'}</small></strong>
            <div className="today-bar is-workout"><span style={{ width: `${Math.min(100, summary.todayWorkouts * 100)}%` }} /></div>
            <em>{lang === 'pl' ? 'Seria' : 'Streak'}: {user.streak || 0} {lang === 'pl' ? 'dni' : 'days'}</em>
          </div>
          <ChevronRight size={14} />
        </button>

        <button type="button" className="today-tile" onClick={() => navigate('/progress')}>
          <span className="today-icon is-protein"><Flame size={16} /></span>
          <div className="today-tile-main">
            <span>{lang === 'pl' ? 'Białko' : 'Protein'}</span>
            <strong>{Math.round(summary.macros.protein)} <small>g</small></strong>
            <div className="today-bar is-protein"><span style={{ width: `${pct(summary.macros.protein, summary.targets.protein)}%` }} /></div>
            <em>{lang === 'pl' ? `cel ${summary.targets.protein} g` : `goal ${summary.targets.protein} g`}</em>
          </div>
          <ChevronRight size={14} />
        </button>
      </div>
    </section>
  );
};
