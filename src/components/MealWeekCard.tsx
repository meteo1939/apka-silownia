import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Check, Copy, Plus, RefreshCw, ShoppingCart } from 'lucide-react';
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
  const [showShopping, setShowShopping] = useState(false);
  const [copied, setCopied] = useState(false);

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

  const shoppingList = (() => {
    if (!user || !targets) return [];
    const preference = readPreference(user.id);
    const totals = new Map<string, { name: string; grams: number }>();
    for (let day = 0; day < 7; day += 1) {
      const date = new Date();
      date.setDate(date.getDate() + day - todayPlanIndex(date));
      const meals = buildLocalMealSuggestions({
        remaining: {
          calories: targets.calories,
          protein: targets.protein,
          carbs: targets.carbs,
          fat: targets.fat,
        },
        preference,
        locale,
        variant: variant + day,
        now: date,
      });
      for (const meal of meals) {
        for (const item of meal.items) {
          const existing = totals.get(item.foodId);
          totals.set(item.foodId, {
            name: item.name,
            grams: (existing?.grams ?? 0) + item.grams,
          });
        }
      }
    }
    return Array.from(totals.values())
      .map(item => ({ ...item, grams: Math.ceil(item.grams / 10) * 10 }))
      .sort((a, b) => a.name.localeCompare(b.name));
  })();

  const copyShoppingList = async () => {
    const text = shoppingList.map(item => `${item.name}: ${item.grams} g`).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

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
        <div className="diet-week-actions">
          <button
            type="button"
            className={`btn btn-ghost${showShopping ? ' is-active' : ''}`}
            onClick={() => setShowShopping(current => !current)}
            aria-expanded={showShopping}
          >
            <ShoppingCart size={14} /> {lang === 'pl' ? 'Lista zakupów' : 'Shopping list'}
          </button>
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
      </div>

      <p className="diet-desc">{t('diet.weekDesc')}</p>

      {showShopping && (
        <div className="diet-shopping">
          <div className="diet-shopping-head">
            <div>
              <span className="eyebrow">{lang === 'pl' ? 'Gotowe na zakupy' : 'Ready to shop'}</span>
              <strong>{lang === 'pl' ? 'Lista na 7 dni' : '7-day shopping list'}</strong>
            </div>
            <button type="button" className="btn btn-secondary" onClick={() => void copyShoppingList()}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? (lang === 'pl' ? 'Skopiowano' : 'Copied') : (lang === 'pl' ? 'Kopiuj' : 'Copy')}
            </button>
          </div>
          <ul className="diet-shopping-list">
            {shoppingList.map(item => (
              <li key={item.name}>
                <span>{item.name}</span>
                <strong>{item.grams} g</strong>
              </li>
            ))}
          </ul>
        </div>
      )}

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
