import { CalendarDays, Play } from 'lucide-react';
import { useTranslation } from '../lib/translations';
import { todayPlanIndex, weekdayLabels, type WeeklyPlan } from '../lib/weeklyPlan';

const PLAN_OPTIONS = ['fbw', 'home', 'dumbbell', 'ppl', 'upper_lower', 'bro_split'];

interface WeeklyPlanCardProps {
  plan: WeeklyPlan;
  onChange: (plan: WeeklyPlan) => void;
  onStart: (planId: string) => void;
}

export const WeeklyPlanCard = ({ plan, onChange, onStart }: WeeklyPlanCardProps) => {
  const { t, lang } = useTranslation();
  const today = todayPlanIndex();
  const labels = lang === 'en' ? weekdayLabels.en : weekdayLabels.pl;
  const todayPlan = plan[today];

  const updateDay = (index: number, value: string) => {
    const next = [...plan];
    next[index] = value || null;
    onChange(next);
  };

  return (
    <section className="card week-plan" aria-labelledby="week-plan-title">
      <div className="week-plan-head">
        <div>
          <span className="eyebrow">{t('workout.weekPlanEyebrow')}</span>
          <h3 id="week-plan-title">{t('workout.weekPlanTitle')}</h3>
        </div>
        <span className="week-plan-today">
          <CalendarDays size={14} /> {t('workout.weekPlanToday')}: {labels[today]}
        </span>
      </div>

      <p className="week-plan-desc">{t('workout.weekPlanDesc')}</p>

      <div className="week-plan-grid">
        {plan.map((value, index) => (
          <label key={index} className={`week-plan-day${index === today ? ' is-today' : ''}`}>
            <span>{labels[index]}</span>
            <select value={value ?? ''} onChange={event => updateDay(index, event.target.value)}>
              <option value="">{t('workout.weekPlanRest')}</option>
              {PLAN_OPTIONS.map(id => (
                <option key={id} value={id}>{t(`workout.plans.${id}.name`, id)}</option>
              ))}
            </select>
          </label>
        ))}
      </div>

      <div className="week-plan-actions">
        {todayPlan ? (
          <>
            <span>{t('workout.weekPlanTodayPlan')}: <strong>{t(`workout.plans.${todayPlan}.name`, todayPlan)}</strong></span>
            <button type="button" className="btn btn-primary" onClick={() => onStart(todayPlan)}>
              <Play size={15} /> {t('workout.weekPlanStart')}
            </button>
          </>
        ) : (
          <span>{t('workout.weekPlanEmpty')}</span>
        )}
      </div>
    </section>
  );
};
