import { useMemo, useState, type CSSProperties } from 'react';
import {
  CalendarDays,
  Check,
  Circle,
  Dumbbell,
  Flame,
  House,
  Moon,
  Play,
  RotateCcw,
  Swords,
  Target,
  X,
} from 'lucide-react';
import { useTranslation } from '../lib/translations';
import { todayPlanIndex, weekdayLabels, type WeeklyPlan } from '../lib/weeklyPlan';
import { Modal } from './Modal';

const PLAN_OPTIONS = [
  { id: 'fbw', days: 3, level: 'beginner', icon: Circle, color: '#9aa3ad' },
  { id: 'home', days: 3, level: 'beginner', icon: House, color: '#7fa88b' },
  { id: 'dumbbell', days: 3, level: 'intermediate', icon: Dumbbell, color: '#c2a05a' },
  { id: 'ppl', days: 3, level: 'intermediate', icon: Flame, color: '#8fa7c4' },
  { id: 'upper_lower', days: 4, level: 'intermediate', icon: Target, color: '#b08a9e' },
  { id: 'bro_split', days: 5, level: 'advanced', icon: Swords, color: '#cf6f6f' },
] as const;

const PLAN_BY_ID = new Map<string, (typeof PLAN_OPTIONS)[number]>(
  PLAN_OPTIONS.map(option => [option.id, option]),
);

interface WeeklyPlanCardProps {
  plan: WeeklyPlan;
  onChange: (plan: WeeklyPlan) => void;
  onStart: (planId: string) => void;
}

export const WeeklyPlanCard = ({ plan, onChange, onStart }: WeeklyPlanCardProps) => {
  const { t, lang } = useTranslation();
  const today = todayPlanIndex();
  const labels = lang === 'en' ? weekdayLabels.en : weekdayLabels.pl;
  const [pickerDay, setPickerDay] = useState<number | null>(null);

  const dates = useMemo(() => {
    const monday = new Date();
    monday.setDate(monday.getDate() - today);
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + index);
      return date;
    });
  }, [today]);

  const todayPlan = plan[today];
  const trainingDays = plan.filter(Boolean).length;
  const restDays = 7 - trainingDays;
  const selectedValue = pickerDay === null ? null : plan[pickerDay];
  const selectedDate = pickerDay === null ? null : dates[pickerDay];
  const selectedOption = selectedValue ? PLAN_BY_ID.get(selectedValue) : null;

  const levelLabel = (level: string) => {
    if (level === 'beginner') return lang === 'pl' ? 'Początkujący' : 'Beginner';
    if (level === 'advanced') return lang === 'pl' ? 'Zaawansowany' : 'Advanced';
    return lang === 'pl' ? 'Średni' : 'Intermediate';
  };

  const updateDay = (index: number, value: string | null) => {
    const next = [...plan];
    next[index] = value;
    onChange(next);
    setPickerDay(null);
  };

  const clearWeek = () => {
    if (!window.confirm(lang === 'pl' ? 'Wyczyścić cały plan tygodnia?' : 'Clear the whole weekly plan?')) return;
    onChange(Array.from({ length: 7 }, () => null));
  };

  return (
    <>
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

        <div className="week-plan-summary" aria-label={lang === 'pl' ? 'Podsumowanie tygodnia' : 'Week summary'}>
          <span><Dumbbell size={13} /> {trainingDays} {lang === 'pl' ? 'treningów' : 'workouts'}</span>
          <span><Moon size={13} /> {restDays} {lang === 'pl' ? 'dni odpoczynku' : 'rest days'}</span>
          <button type="button" className="week-plan-clear" onClick={clearWeek} disabled={trainingDays === 0}>
            <RotateCcw size={12} /> {lang === 'pl' ? 'Wyczyść tydzień' : 'Clear week'}
          </button>
        </div>

        <div className="week-plan-days">
          {plan.map((value, index) => {
            const option = value ? PLAN_BY_ID.get(value) : null;
            const Icon = option?.icon ?? Moon;
            const isToday = index === today;
            const date = dates[index];
            return (
              <button
                key={index}
                type="button"
                className={`week-day-card${isToday ? ' is-today' : ''}${value ? ' is-training' : ' is-rest'}`}
                onClick={() => setPickerDay(index)}
                aria-label={`${labels[index]}, ${value ? t(`workout.plans.${value}.name`, value) : t('workout.weekPlanRest')}`}
                style={option ? { '--day-accent': option.color } as CSSProperties : undefined}
              >
                <span className="week-day-label">
                  {labels[index]}
                  <em>{date.getDate()}</em>
                </span>
                <span className="week-day-icon"><Icon size={17} /></span>
                <strong className="week-day-name">
                  {value ? t(`workout.plans.${value}.name`, value) : t('workout.weekPlanRest')}
                </strong>
                <span className="week-day-meta">
                  {option ? `${option.days}× / ${lang === 'pl' ? 'tyg.' : 'week'}` : (lang === 'pl' ? 'Regeneracja' : 'Recovery')}
                </span>
                <span className="week-day-edit">{lang === 'pl' ? 'Zmień' : 'Change'}</span>
              </button>
            );
          })}
        </div>

        <div className="week-plan-footer">
          <div className="week-plan-today-card">
            <span className="week-plan-today-icon"><CalendarDays size={17} /></span>
            <div>
              <span className="eyebrow">{lang === 'pl' ? 'Dziś' : 'Today'} · {labels[today]}</span>
              <strong>{todayPlan ? t(`workout.plans.${todayPlan}.name`, todayPlan) : (lang === 'pl' ? 'Dzień regeneracji' : 'Recovery day')}</strong>
              <small>
                {todayPlan
                  ? t(`workout.plans.${todayPlan}.desc`, '')
                  : (lang === 'pl' ? 'Odpoczynek jest częścią planu. Możesz też wybrać trening na dziś.' : 'Rest is part of the plan. You can still choose a workout for today.')}
              </small>
            </div>
          </div>
          <div className="week-plan-footer-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setPickerDay(today)}>
              <Dumbbell size={14} /> {lang === 'pl' ? 'Zmień dzisiejszy plan' : 'Change today'}
            </button>
            {todayPlan && (
              <button type="button" className="btn btn-primary" onClick={() => onStart(todayPlan)}>
                <Play size={15} /> {t('workout.weekPlanStart')}
              </button>
            )}
          </div>
        </div>
      </section>

      <Modal
        open={pickerDay !== null}
        onClose={() => setPickerDay(null)}
        label={lang === 'pl' ? 'Wybierz plan dnia' : 'Choose a day plan'}
        cardStyle={{ padding: '20px', width: '100%', maxWidth: '620px' }}
      >
        <div className="week-plan-picker-head">
          <div>
            <span className="eyebrow">
              {selectedDate
                ? selectedDate.toLocaleDateString(lang === 'pl' ? 'pl-PL' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
                : ''}
            </span>
            <h3>{lang === 'pl' ? 'Co robimy tego dnia?' : 'What are we doing this day?'}</h3>
          </div>
          <button type="button" className="week-plan-picker-close" onClick={() => setPickerDay(null)} aria-label={t('common.close')}>
            <X size={17} />
          </button>
        </div>

        <button
          type="button"
          className={`plan-option is-rest${selectedValue === null ? ' is-selected' : ''}`}
          onClick={() => updateDay(pickerDay!, null)}
          aria-pressed={selectedValue === null}
        >
          <span className="plan-option-icon"><Moon size={18} /></span>
          <span className="plan-option-copy">
            <strong>{lang === 'pl' ? 'Odpoczynek' : 'Rest day'}</strong>
            <small>{lang === 'pl' ? 'Regeneracja, sen i przygotowanie do kolejnego treningu.' : 'Recovery, sleep and preparation for the next workout.'}</small>
          </span>
          {selectedValue === null && <Check size={16} color="var(--accent)" />}
        </button>

        <div className="plan-option-grid">
          {PLAN_OPTIONS.map(option => {
            const Icon = option.icon;
            const isSelected = selectedValue === option.id;
            return (
              <button
                key={option.id}
                type="button"
                className={`plan-option${isSelected ? ' is-selected' : ''}`}
                onClick={() => updateDay(pickerDay!, option.id)}
                aria-pressed={isSelected}
                style={{ '--plan-accent': option.color } as CSSProperties}
              >
                <span className="plan-option-icon"><Icon size={18} /></span>
                <span className="plan-option-copy">
                  <strong>{t(`workout.plans.${option.id}.name`, option.id)}</strong>
                  <small>{t(`workout.plans.${option.id}.desc`, '')}</small>
                  <em>{levelLabel(option.level)} · {option.days} {lang === 'pl' ? 'dni/tyg.' : 'days/week'}</em>
                </span>
                {isSelected && <Check size={16} color="var(--accent)" />}
              </button>
            );
          })}
        </div>

        {selectedOption && (
          <p className="week-plan-picker-note">
            {lang === 'pl'
              ? `Wybrany plan: ${t(`workout.plans.${selectedOption.id}.name`, selectedOption.id)}.`
              : `Selected: ${t(`workout.plans.${selectedOption.id}.name`, selectedOption.id)}.`}
          </p>
        )}
      </Modal>
    </>
  );
};
