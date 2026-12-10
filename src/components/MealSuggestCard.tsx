import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  Check,
  Flame,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Utensils,
  Wand2,
} from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useTranslation } from '../lib/translations';
import { useToast } from './toastContext';
import { AI_DAILY_LIMIT } from '../lib/ai/limits';
import { requestMealPlan } from '../lib/ai/aiClient';
import { getConsumedMacros, getDietTargets, getRemainingDiet } from '../lib/diet/targets';
import { buildLocalMealSuggestions } from '../lib/diet/mealPlanner';
import { estimateMealFromText } from '../lib/diet/mealParser';
import type {
  DietPreference,
  MealEstimate,
  MealRequestContext,
  MealSuggestion,
} from '../lib/diet/types';

const PREFERENCES: DietPreference[] = ['balanced', 'high_protein', 'vegetarian', 'vegan', 'low_carb'];

const preferenceLabel: Record<DietPreference, string> = {
  balanced: 'diet.preferences.balanced',
  high_protein: 'diet.preferences.highProtein',
  vegetarian: 'diet.preferences.vegetarian',
  vegan: 'diet.preferences.vegan',
  low_carb: 'diet.preferences.lowCarb',
};

const readPreference = (userId: string | undefined): DietPreference => {
  if (!userId) return 'balanced';
  try {
    const stored = localStorage.getItem(`fitquest_diet_pref_${userId}`);
    if (stored && (PREFERENCES as string[]).includes(stored)) return stored as DietPreference;
  } catch {
    // Storage may be unavailable.
  }
  return 'balanced';
};

export const MealSuggestCard = () => {
  const { t, lang } = useTranslation();
  const user = useAuthStore(state => state.user);
  const onboarding = useAuthStore(state => state.onboarding);
  const logMeal = useAuthStore(state => state.logMeal);
  const updateProfile = useAuthStore(state => state.updateProfile);
  const toast = useToast();

  const locale = lang === 'en' ? 'en' : 'pl';
  const [preference, setPreference] = useState<DietPreference>(() => readPreference(user?.id));
  const [variant, setVariant] = useState(0);
  const [suggestions, setSuggestions] = useState<MealSuggestion[] | null>(null);
  const [aiMeta, setAiMeta] = useState<{ title: string; summary: string; warning?: string } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [enabling, setEnabling] = useState(false);
  const [showConsent, setShowConsent] = useState(false);
  const [remainingQuota, setRemainingQuota] = useState<number | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  const [mealText, setMealText] = useState('');
  const [estimate, setEstimate] = useState<MealEstimate | null>(null);
  const [estimateError, setEstimateError] = useState<string | null>(null);

  const diet = useMemo(() => {
    if (!user) return null;
    const targets = getDietTargets(user.weight, user.height, onboarding);
    const consumed = getConsumedMacros(user.meals ?? []);
    return {
      targets,
      consumed,
      remaining: getRemainingDiet(targets, user.consumedCalories || 0, consumed),
    };
  }, [user, onboarding]);

  if (!user || !diet) return null;

  const used = remainingQuota !== undefined ? Math.max(0, AI_DAILY_LIMIT - remainingQuota) : 0;

  const changePreference = (next: DietPreference) => {
    setPreference(next);
    setSuggestions(null);
    setAiMeta(null);
    setError(null);
    try {
      localStorage.setItem(`fitquest_diet_pref_${user.id}`, next);
    } catch {
      // Preference is still active in memory.
    }
  };

  const generateLocal = (): MealSuggestion[] => {
    if (diet.remaining.calories <= 0) {
      setError(t('diet.noBudget'));
      setSuggestions(null);
      return [];
    }
    const next = buildLocalMealSuggestions({
      remaining: diet.remaining,
      preference,
      locale,
      variant,
      now: new Date(),
    });
    if (next.length === 0) {
      setError(t('diet.noSuggestion'));
      return [];
    }
    setSuggestions(next);
    setAiMeta(null);
    setError(null);
    setVariant(value => value + 1);
    return next;
  };

  const requestAi = async () => {
    if (aiLoading) return;
    if (diet.remaining.calories <= 0) {
      setError(t('diet.noBudget'));
      return;
    }
    if (!suggestions) generateLocal();

    const context: MealRequestContext = {
      version: 1,
      locale,
      goal: onboarding?.goal ?? 'maintain',
      preference,
      remainingCalories: diet.remaining.calories,
      remainingProtein: diet.remaining.protein,
      remainingCarbs: diet.remaining.carbs,
      remainingFat: diet.remaining.fat,
      mealsToday: (user.meals ?? []).length,
    };

    setAiLoading(true);
    setError(null);
    const result = await requestMealPlan(context);
    setAiLoading(false);

    if (result.ok) {
      setSuggestions(result.plan.meals);
      setAiMeta({
        title: result.plan.title,
        summary: result.plan.summary,
        warning: result.plan.warning,
      });
      if (result.remaining !== undefined) setRemainingQuota(result.remaining);
      return;
    }

    if (result.remaining !== undefined) setRemainingQuota(result.remaining);
    if (result.reason === 'consent') {
      setShowConsent(true);
      return;
    }

    generateLocal();
    setError(
      result.reason === 'quota'
        ? t('diet.aiQuotaExceeded')
        : result.reason === 'invalid'
          ? t('diet.aiInvalid')
          : t('diet.aiError'),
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
    await updateProfile({ aiEnabled: true, aiConsentAt: new Date().toISOString() });
    setEnabling(false);
    setShowConsent(false);
    toast({ text: t('diet.aiOn'), tone: 'success' });
    await requestAi();
  };

  const logSuggestion = async (meal: MealSuggestion) => {
    const name = `${meal.title}: ${meal.items.map(item => `${item.name} ${item.grams} g`).join(', ')}`;
    await logMeal(name, meal.calories, {
      protein: meal.protein,
      carbs: meal.carbs,
      fat: meal.fat,
    });
    toast({ text: t('diet.suggestionAdded'), tone: 'success' });
    setSuggestions(null);
    setAiMeta(null);
  };

  const handleEstimate = () => {
    const result = estimateMealFromText(mealText, locale);
    setEstimate(result);
    setEstimateError(result ? null : t('diet.estimateEmpty'));
  };

  const logEstimate = async () => {
    if (!estimate) return;
    await logMeal(estimate.name, estimate.calories, {
      protein: estimate.protein,
      carbs: estimate.carbs,
      fat: estimate.fat,
    });
    toast({ text: t('diet.estimateAdded'), tone: 'success' });
    setMealText('');
    setEstimate(null);
    setEstimateError(null);
  };

  return (
    <section className="card diet-card" aria-labelledby="diet-title">
      <div className="game-head">
        <div className="game-heading">
          <span className="game-icon" aria-hidden="true"><Utensils size={19} /></span>
          <div>
            <span className="eyebrow">{t('diet.eyebrow')}</span>
            <h3 id="diet-title" className="game-title">{t('diet.title')}</h3>
          </div>
        </div>
        <span className="game-badge">
          <Flame size={12} /> {diet.remaining.calories} {t('diet.kcalLeft')}
        </span>
      </div>

      <p className="diet-desc">{t('diet.desc')}</p>

      <div className="diet-remaining" role="list" aria-label={t('diet.remainingLabel')}>
        <div role="listitem"><span>{t('diet.kcal')}</span><strong>{diet.remaining.calories}</strong></div>
        <div role="listitem"><span>{t('diet.protein')}</span><strong>{diet.remaining.protein} g</strong></div>
        <div role="listitem"><span>{t('diet.carbs')}</span><strong>{diet.remaining.carbs} g</strong></div>
        <div role="listitem"><span>{t('diet.fat')}</span><strong>{diet.remaining.fat} g</strong></div>
      </div>

      <div className="diet-toolbar">
        <label className="diet-pref">
          <span>{t('diet.preference')}</span>
          <select value={preference} onChange={event => changePreference(event.target.value as DietPreference)}>
            {PREFERENCES.map(option => (
              <option key={option} value={option}>{t(preferenceLabel[option])}</option>
            ))}
          </select>
        </label>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => generateLocal()}
          disabled={aiLoading}
        >
          <Wand2 size={15} />
          {suggestions ? t('diet.regenerate') : t('diet.suggest')}
        </button>

        {user.aiEnabled ? (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleAiClick}
            disabled={aiLoading || remainingQuota === 0}
          >
            {aiLoading ? <RefreshCw size={15} className="spin" /> : <Sparkles size={15} />}
            {aiLoading ? t('diet.aiThinking') : t('diet.askAi')}
          </button>
        ) : (
          <button type="button" className="btn btn-secondary" onClick={handleAiClick} disabled={aiLoading}>
            <Sparkles size={15} />
            {t('diet.enableAi')}
          </button>
        )}
      </div>

      {showConsent && (
        <div className="plan-consent" role="region" aria-label={t('diet.consentTitle')}>
          <h4>{t('diet.consentTitle')}</h4>
          <p>{t('diet.consentText')}</p>
          <p className="plan-consent-note">{t('diet.consentNote')}</p>
          <div className="plan-consent-actions">
            <button type="button" className="btn btn-primary" onClick={() => void handleEnable()} disabled={enabling}>
              {enabling ? t('common.loading') : t('diet.consentAccept')}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setShowConsent(false)} disabled={enabling}>
              {t('common.cancel')}
            </button>
          </div>
        </div>
      )}

      {aiMeta && (
        <div className="diet-ai-meta">
          <strong>{aiMeta.title}</strong>
          <span>{aiMeta.summary}</span>
        </div>
      )}

      {suggestions && suggestions.length > 0 && (
        <div className="diet-suggestions">
          {suggestions.map(meal => (
            <article key={meal.id} className="diet-meal">
              <div className="diet-meal-head">
                <div>
                  <h4>{meal.title}</h4>
                  <p>{meal.description}</p>
                </div>
                <span className={`badge${meal.source === 'llm' ? ' badge-accent' : ''}`}>
                  {meal.source === 'llm' ? t('diet.aiBadge') : t('diet.localBadge')}
                </span>
              </div>

              <div className="diet-macros">
                <span className="is-calories"><Flame size={12} /> {meal.calories} kcal</span>
                <span>P {meal.protein} g</span>
                <span>C {meal.carbs} g</span>
                <span>F {meal.fat} g</span>
              </div>

              <ul className="diet-items">
                {meal.items.map(item => (
                  <li key={`${meal.id}-${item.foodId}`}>
                    <span>{item.name}</span>
                    <span>{item.grams} g</span>
                  </li>
                ))}
              </ul>

              <button type="button" className="btn btn-primary diet-add" onClick={() => void logSuggestion(meal)}>
                <Plus size={15} /> {t('diet.add')}
              </button>
            </article>
          ))}
        </div>
      )}

      {aiMeta?.warning && (
        <p className="coach-warning">
          <AlertTriangle size={13} />
          <span>{aiMeta.warning}</span>
        </p>
      )}

      {error && <p className="coach-error" role="status">{error}</p>}

      {remainingQuota !== undefined && (
        <p className="coach-quota">
          {t('diet.quota').replace('{used}', String(used)).replace('{limit}', String(AI_DAILY_LIMIT))}
        </p>
      )}

      <div className="diet-estimate">
        <div className="diet-estimate-head">
          <span className="game-icon"><Calculator size={18} /></span>
          <div>
            <h4>{t('diet.estimateTitle')}</h4>
            <p>{t('diet.estimateDesc')}</p>
          </div>
        </div>

        <textarea
          className="diet-textarea"
          value={mealText}
          onChange={event => {
            setMealText(event.target.value);
            setEstimate(null);
            setEstimateError(null);
          }}
          placeholder={t('diet.estimatePlaceholder')}
          rows={2}
        />

        <div className="diet-estimate-actions">
          <button type="button" className="btn btn-secondary" onClick={handleEstimate} disabled={!mealText.trim()}>
            <Calculator size={15} /> {t('diet.estimateButton')}
          </button>
          {estimate && (
            <button type="button" className="btn btn-primary" onClick={() => void logEstimate()}>
              <Check size={15} /> {t('diet.estimateAdd')}
            </button>
          )}
        </div>

        {estimateError && <p className="coach-error">{estimateError}</p>}

        {estimate && (
          <div className="diet-estimate-result">
            <strong>{estimate.calories} kcal</strong>
            <span>P {estimate.protein} g · C {estimate.carbs} g · F {estimate.fat} g</span>
            <p>{estimate.items.map(item => `${item.name} ${item.grams} g`).join(' · ')}</p>
            {estimate.unmatched.length > 0 && (
              <p className="diet-unmatched">
                {t('diet.unmatched')} {estimate.unmatched.join(', ')}
              </p>
            )}
          </div>
        )}
      </div>

      <p className="diet-privacy">
        <ShieldCheck size={13} />
        <span>{t('diet.privacy')}</span>
      </p>
    </section>
  );
};
