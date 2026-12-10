import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Plus, RefreshCw } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useTranslation } from '../lib/translations';
import { useToast } from './toastContext';
import { getDietTargets } from '../lib/diet/targets';
import { buildLocalMealSuggestions } from '../lib/diet/mealPlanner';
import { todayPlanIndex, weekdayLabels } from '../lib/weeklyPlan';
import type { DietPreference, MealSuggestion } from '../lib/diet/types';

const readPreference = (userId: string): DietPreference => {
  try {
    const value = localStorage.getItem(`fitquest_diet_pref_${userId}`);
    if (value && ['balanced', 'high_protein', 'vegetarian', 'vegan', 'low_carb'].includes(value)) {
      return value as DietPreference;
    }
  } catch {
    // Fall back to balanced.
  }
  return 'balanced';
};

export const MealWeekCard = () => {
  const { t, lang } = useTranslation();
  const user = useAuthStore(state => state.user);
  const onboarding = useAuthStore(state => state.onboarding);
  const logMeal = useAuthStore(state => state.logMeal);
  const toast = useToast();
  const [selected, setSelected] = useState(() => todayPlanIndex());
  const [plans, setPlans] = useState<Record<number, MealSuggestion[]>>({});
  const [variant, setVariant] = useState(0);

  const locale = lang === 'en' ? 'en' : 'pl';
  const labels = lang === 'en' ? weekdayLabels.en : weekdayLabels.pl;
  const targets = useMemo(
    () => (user ? getDietTargets(user.weight, user.height, onboarding) : null),
    [user, onboarding]
  );

  const generate = (day: number, nextVariant = variant) => {
    if (!user || !targets) return;
    const preference = readPreference(user.id);
    const date = new Date();
    const delta = day - todayPlanIndex(date);
    date.setDate(date.getDate() + delta);
    const meals = buildLocalMealSuggestions({
      remaining: {
        calories: targets.calories,
        protein: targets.protein,
        carbs: targets.carbs,
        fat: targets.fat,
      },
      preference,
      locale,
      variant: nextVariant + day,
      now: date,
    });
    setPlans(prev => ({ ...prev, [day]: meals }));
  };

  useEffect(() => {
    if (!user || !targets) return;
    if (plans[selected]) return;
    generate(selected);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, plans, user?.id, targets?.calories]);

  if (!user || !targets) return null;

  const current = plans[selected] ?? [];

  const addMeal = async (meal: MealSuggestion) => {
    const name = `${meal.title}: ${meal.items.map(item => `${item.name} ${item.grams} g`).join(', ')}`;
    await logMeal(name, meal.calories, {
      protein: meal.protein,
      carbs: meal.carbs,
      fat: meal.fat,
    });
    toast({ text: t('diet.suggestionAdded'), tone: 'success' });
  };

  return (
    <section className="card diet-week" aria-labelledby="diet-week-title">
      <div className="game-head">
        <div className="game-heading">
          <span className="game-icon" aria-hidden="true"><CalendarDays size={19} /></span>
          <div>
            <span className="eyebrow">{t('diet.weekEyebrow')}</span>
            <h3 id="diet-week-title" className="game-title">{t('diet.weekTitle')}</h3>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            const next = variant + 1;
            setVariant(next);
            generate(selected, next);
          }}
        >
          <RefreshCw size={14} /> {t('diet.weekGenerate')}
        </button>
      </div>

      <p className="diet-desc">{t('diet.weekDesc')}</p>

      <div className="diet-week-tabs" role="tablist" aria-label={t('diet.weekTitle')}>
        {labels.map((label, index) => (
          <button
            key={label}
            type="button"
            role="tab"
            aria-selected={selected === index}
            className={`diet-week-tab${selected === index ? ' is-active' : ''}`}
            onClick={() => setSelected(index)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="diet-suggestions">
        {current.map(meal => (
          <article key={meal.id} className="diet-meal">
            <div className="diet-meal-head">
              <div>
                <h4>{meal.title}</h4>
                <p>{meal.description}</p>
              </div>
              <span className="badge">{t('diet.localBadge')}</span>
            </div>
            <div className="diet-macros">
              <span className="is-calories">{meal.calories} kcal</span>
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
            <button type="button" className="btn btn-primary diet-add" onClick={() => void addMeal(meal)}>
              <Plus size={15} /> {t('diet.add')}
            </button>
          </article>
        ))}
      </div>
    </section>
  );
};
