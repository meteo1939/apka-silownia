import { useState } from 'react';
import {
  AlertTriangle,
  Dumbbell,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { AI_DAILY_LIMIT } from '../lib/ai/limits';
import { requestWorkoutPlan } from '../lib/ai/aiClient';
import { buildLocalPlan, buildPlanRequestContext } from '../lib/plan/planGenerator';
import { COACH_MUSCLES, type CoachContext, type CoachMuscle } from '../lib/coach/types';
import type { WorkoutPlanSuggestion } from '../lib/coach/planTypes';
import { useAuthStore, type UserProfile } from '../store/useAuthStore';
import { useTranslation, translateExerciseName } from '../lib/translations';
import { useToast } from './toastContext';

const QUICK_SETS: { key: 'upper' | 'lower' | 'full'; muscles: CoachMuscle[] }[] = [
  { key: 'upper', muscles: ['Chest', 'Back', 'Shoulders', 'Arms'] },
  { key: 'lower', muscles: ['Legs', 'Core'] },
  { key: 'full', muscles: [...COACH_MUSCLES] },
];

interface PlanSuggestCardProps {
  user: UserProfile;
  coachContext: CoachContext | null;
  onStart: (plan: WorkoutPlanSuggestion) => void;
  suggestedMuscle?: string | null;
}

export const PlanSuggestCard = ({ user, coachContext, onStart, suggestedMuscle }: PlanSuggestCardProps) => {
  const { t, lang } = useTranslation();
  const updateProfile = useAuthStore(state => state.updateProfile);
  const toast = useToast();

  const [muscles, setMuscles] = useState<CoachMuscle[]>(() => (
    suggestedMuscle && (COACH_MUSCLES as readonly string[]).includes(suggestedMuscle)
      ? [suggestedMuscle as CoachMuscle]
      : []
  ));
  const [plan, setPlan] = useState<WorkoutPlanSuggestion | null>(null);
  const [variant, setVariant] = useState(0);
  const [aiLoading, setAiLoading] = useState(false);
  const [enabling, setEnabling] = useState(false);
  const [showConsent, setShowConsent] = useState(false);
  const [remaining, setRemaining] = useState<number | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  const locale = coachContext?.locale ?? (lang === 'en' ? 'en' : 'pl');
  const used = remaining !== undefined ? Math.max(0, AI_DAILY_LIMIT - remaining) : 0;

  const selectMuscles = (next: CoachMuscle[]) => {
    setMuscles(next);
    setPlan(null);
    setError(null);
  };

  const toggleMuscle = (muscle: CoachMuscle) => {
    selectMuscles(
      muscles.includes(muscle)
        ? muscles.filter(item => item !== muscle)
        : [...muscles, muscle],
    );
  };

  const generateLocal = (): WorkoutPlanSuggestion | null => {
    if (!coachContext || muscles.length === 0) return null;
    const next = buildLocalPlan({
      muscles,
      goal: coachContext.goal,
      level: coachContext.level,
      equipment: coachContext.equipment,
      locale,
      variant,
    });
    if (!next) {
      setError(t('workout.planNoExercises'));
      return null;
    }
    setPlan(next);
    setError(null);
    setVariant(value => value + 1);
    return next;
  };

  const requestAi = async () => {
    if (!coachContext || muscles.length === 0 || aiLoading) return;
    // Plan lokalny jest gotowy od razu — AI tylko go personalizuje.
    if (!plan) generateLocal();

    setAiLoading(true);
    setError(null);
    const result = await requestWorkoutPlan(buildPlanRequestContext(coachContext, muscles));
    setAiLoading(false);

    if (result.ok) {
      setPlan(result.plan);
      if (result.remaining !== undefined) setRemaining(result.remaining);
      return;
    }

    if (result.remaining !== undefined) setRemaining(result.remaining);
    if (result.reason === 'consent') {
      setShowConsent(true);
      return;
    }

    setError(
      result.reason === 'quota'
        ? t('workout.planQuotaExceeded')
        : result.reason === 'invalid'
          ? t('workout.planAiInvalid')
          : t('workout.planAiError'),
    );
  };

  const handleAiClick = () => {
    if (!user.aiEnabled) {
      setShowConsent(true);
      return;
    }
    void requestAi();
  };

  const handleEnable = async () => {
    setEnabling(true);
    await updateProfile({
      aiEnabled: true,
      aiConsentAt: new Date().toISOString(),
    });
    setEnabling(false);
    setShowConsent(false);
    toast({ text: t('workout.planAiOn'), tone: 'success' });
    await requestAi();
  };

  return (
    <section className="card plan-card dashboard-full" aria-labelledby="plan-suggest-title">
      <div className="plan-head">
        <div className="plan-heading">
          <span className="plan-icon" aria-hidden="true">
            <Wand2 size={19} />
          </span>
          <div>
            <span className="eyebrow plan-eyebrow">{t('workout.planEyebrow')}</span>
            <h3 id="plan-suggest-title" className="plan-title">{t('workout.planTitle')}</h3>
          </div>
        </div>
        {plan && (
          <span className={`badge${plan.source === 'llm' ? ' badge-accent' : ''}`}>
            {plan.source === 'llm' ? t('workout.planAiBadge') : t('workout.planLocalBadge')}
          </span>
        )}
      </div>

      <p className="plan-desc">{t('workout.planDesc')}</p>

      <div className="plan-muscles" role="group" aria-label={t('workout.planMusclesLabel')}>
        {COACH_MUSCLES.map(muscle => {
          const active = muscles.includes(muscle);
          return (
            <button
              key={muscle}
              type="button"
              className={`plan-chip${active ? ' is-active' : ''}`}
              aria-pressed={active}
              onClick={() => toggleMuscle(muscle)}
            >
              {t(`dashboard.${muscle.toLowerCase()}`, muscle)}
            </button>
          );
        })}
      </div>

      <div className="plan-quick">
        <span>{t('workout.planQuickPick')}</span>
        {QUICK_SETS.map(set => (
          <button
            key={set.key}
            type="button"
            onClick={() => selectMuscles([...set.muscles])}
          >
            {t(`workout.planQuick.${set.key}`)}
          </button>
        ))}
        {muscles.length > 0 && (
          <button type="button" onClick={() => selectMuscles([])}>
            {t('workout.planClear')}
          </button>
        )}
      </div>

      <div className="plan-toolbar">
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => generateLocal()}
          disabled={muscles.length === 0 || aiLoading}
        >
          <Dumbbell size={15} />
          {plan ? t('workout.planRegenerate') : t('workout.planGenerate')}
        </button>
        {user.aiEnabled ? (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleAiClick}
            disabled={muscles.length === 0 || aiLoading || remaining === 0}
          >
            {aiLoading ? <RefreshCw size={15} className="spin" /> : <Sparkles size={15} />}
            {aiLoading ? t('workout.planThinking') : t('workout.planAskAi')}
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleAiClick}
            disabled={muscles.length === 0 || aiLoading}
          >
            <Sparkles size={15} />
            {t('workout.planEnableAi')}
          </button>
        )}
      </div>

      {muscles.length === 0 && <p className="plan-hint">{t('workout.planPickMuscles')}</p>}

      {showConsent && (
        <div className="plan-consent" role="region" aria-label={t('workout.planConsentTitle')}>
          <h4>{t('workout.planConsentTitle')}</h4>
          <p>{t('workout.planConsentText')}</p>
          <p className="plan-consent-note">{t('workout.planConsentNote')}</p>
          <div className="plan-consent-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void handleEnable()}
              disabled={enabling}
            >
              {enabling ? t('common.loading') : t('workout.planConsentAccept')}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setShowConsent(false)}
              disabled={enabling}
            >
              {t('common.cancel')}
            </button>
          </div>
        </div>
      )}

      {plan && (
        <div className="plan-preview">
          <div className="plan-preview-head">
            <div>
              <span className="eyebrow">{t('workout.planPreviewEyebrow')}</span>
              <h4>{plan.title}</h4>
            </div>
            <span className="plan-meta">
              {plan.exercises.length} {t('workout.exercisesUnit')}
            </span>
          </div>

          <p className="plan-summary">{plan.summary}</p>

          <div className="plan-exercise-list">
            {plan.exercises.map(exercise => (
              <div key={exercise.name} className="plan-exercise-row">
                <span className="plan-exercise-name">{translateExerciseName(exercise.name, lang)}</span>
                <span className="plan-exercise-muscle">
                  {t(`dashboard.${exercise.muscle.toLowerCase()}`, exercise.muscle)}
                </span>
                <span className="plan-exercise-sets">{exercise.sets} × {exercise.reps}</span>
              </div>
            ))}
          </div>

          {plan.warning && (
            <p className="coach-warning">
              <AlertTriangle size={13} />
              <span>{plan.warning}</span>
            </p>
          )}

          <button type="button" className="btn btn-primary plan-start" onClick={() => onStart(plan)}>
            <Play size={16} />
            {t('workout.planStart')}
          </button>
        </div>
      )}

      {error && <p className="coach-error" role="status">{error}</p>}

      {remaining !== undefined && (
        <p className="coach-quota">
          {t('workout.planQuota')
            .replace('{used}', String(used))
            .replace('{limit}', String(AI_DAILY_LIMIT))}
        </p>
      )}

      <p className="plan-privacy">
        <ShieldCheck size={14} />
        <span>{t('workout.planPrivacy')}</span>
      </p>
    </section>
  );
};
