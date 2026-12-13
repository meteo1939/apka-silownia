import { useState } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { Navigation } from '../components/Navigation';
import { MealSuggestCard } from '../components/MealSuggestCard';
import { MealWeekCard } from '../components/MealWeekCard';
import { useTranslation } from '../lib/translations';
import type { WorkoutGoal } from '../lib/workoutStorage';
import { mealMacros } from '../lib/nutrition';
import { FOODS } from '../lib/nutrition/foods';
import { getConsumedMacros, getDietTargets } from '../lib/diet/targets';
import { Plus, Trash2, Scale, Search, Sparkles, Flame, Barcode } from 'lucide-react';
import { ProgressRing } from '../components/ProgressRing';
import { WaterTracker } from '../components/WaterTracker';
import { BarcodeScanner } from '../components/BarcodeScanner';

const INGREDIENTS = FOODS;

const GOAL_OPTIONS: { id: WorkoutGoal; labelKey: string }[] = [
  { id: 'mass', labelKey: 'onboarding.goalMass' },
  { id: 'maintain', labelKey: 'onboarding.goalMaintain' },
  { id: 'cut', labelKey: 'onboarding.goalCut' },
];

const translateIngredientName = (name: string, lang: string): string => {
  if (lang === 'pl') return name;
  const food = FOODS.find(candidate => name.startsWith(candidate.name));
  if (!food) return name;
  return name.replace(food.name, food.nameEn);
};

const getDisplayName = (name: string, lang: string) => {
  const rawName = name.split('|')[0].trim();
  return translateIngredientName(rawName, lang);
};

export const Calories = () => {
  const { t, lang } = useTranslation();
  const user = useAuthStore(state => state.user);
  const logMeal = useAuthStore(state => state.logMeal);
  const removeMeal = useAuthStore(state => state.removeMeal);
  const onboarding = useAuthStore(state => state.onboarding);
  const setGoal = useAuthStore(state => state.setGoal);
  
  const [customName, setCustomName] = useState('');
  const [customCalories, setCustomCalories] = useState('');
  const [customProtein, setCustomProtein] = useState('');
  const [customCarbs, setCustomCarbs] = useState('');
  const [customFat, setCustomFat] = useState('');
  
  const [selectedIngredient, setSelectedIngredient] = useState<typeof INGREDIENTS[0] | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [ingredientWeight, setIngredientWeight] = useState('');
  const [showBarcode, setShowBarcode] = useState(false);

  if (!user) return null;

  const targets = getDietTargets(user.weight, user.height, onboarding);
  const tdee = targets.calories;
  const consumed = user.consumedCalories || 0;
  const foodPercent = Math.min(100, Math.round((consumed / tdee) * 100));
  const overLimit = consumed > tdee;

  const proteinTarget = targets.protein;
  const fatTarget = targets.fat;
  const carbsTarget = targets.carbs;

  // Sum current macros
  const totalMacros = getConsumedMacros(user.meals ?? []);
  const totalProtein = totalMacros.protein;
  const totalCarbs = totalMacros.carbs;
  const totalFat = totalMacros.fat;

  const pPercent = Math.min(100, Math.round((totalProtein / proteinTarget) * 100));
  const cPercent = Math.min(100, Math.round((totalCarbs / carbsTarget) * 100));
  const fPercent = Math.min(100, Math.round((totalFat / fatTarget) * 100));

  const handleAddCustomMeal = () => {
    const amount = Number(customCalories);
    if (customName && !isNaN(amount) && amount > 0) {
      const p = customProtein ? Number(customProtein) : 0;
      const c = customCarbs ? Number(customCarbs) : 0;
      const f = customFat ? Number(customFat) : 0;
      
      logMeal(`${customName} |P:${p}g,C:${c}g,F:${f}g`, amount);
      setCustomName('');
      setCustomCalories('');
      setCustomProtein('');
      setCustomCarbs('');
      setCustomFat('');
    }
  };

  const handleAddIngredient = () => {
    const weight = Number(ingredientWeight);
    if (selectedIngredient && !isNaN(weight) && weight > 0) {
      const calculatedCalories = Math.round((selectedIngredient.caloriesPer100g * weight) / 100);
      const p = ((selectedIngredient.protein * weight) / 100).toFixed(1);
      const c = ((selectedIngredient.carbs * weight) / 100).toFixed(1);
      const f = ((selectedIngredient.fat * weight) / 100).toFixed(1);
      
      logMeal(`${selectedIngredient.name} (${weight}g) |P:${p}g,C:${c}g,F:${f}g`, calculatedCalories);
      setIngredientWeight('');
      setSelectedIngredient(null);
      setSearchTerm('');
    }
  };

  const quickAddMeal = (namePl: string, nameEn: string, kcal: number, p: number, c: number, f: number) => {
    const name = lang === 'pl' ? namePl : nameEn;
    logMeal(`${name} |P:${p}g,C:${c}g,F:${f}g`, kcal);
  };

  const handleRemoveMeal = (id: string, calories: number) => {
    removeMeal(id, calories);
  };

  const filteredIngredients = INGREDIENTS.filter(i => {
    const translated = translateIngredientName(i.name, lang);
    return i.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
           translated.toLowerCase().includes(searchTerm.toLowerCase());
  }).slice(0, 5);

  return (
    <>
    <div className="container app-page page-calories page-transition">
      <header className="page-head">
        <div>
          <span className="eyebrow">{t('navigation.calories')}</span>
          <h1 className="page-title">{t('calories.title')}</h1>
          <p className="page-subtitle">
            {lang === 'pl' ? 'Planuj dietę i buduj formę gladiatora' : 'Plan your diet and build your gladiator physique'}
          </p>
        </div>
        <button type="button" className="btn btn-secondary page-head-action" onClick={() => setShowBarcode(true)}>
          <Barcode size={16} /> {lang === 'pl' ? 'Skanuj kod' : 'Scan barcode'}
        </button>
      </header>

      {/* Calories Progress */}
      <section className="nutrition-overview" aria-labelledby="nutrition-overview-title">
        <div className="nutrition-overview-head">
          <div>
            <span className="eyebrow">
              {onboarding
                ? (lang === 'pl' ? 'Cel kalorii z planu' : 'Plan calorie target')
                : (lang === 'pl' ? 'Zapotrzebowanie (TDEE)' : 'Daily Target (TDEE)')}
            </span>
            <h2 id="nutrition-overview-title">
              {lang === 'pl' ? 'Twój bilans dnia' : 'Your daily balance'}
            </h2>
          </div>
          {onboarding && (
            <div className="nutrition-chips">
              <div className="goal-switch" role="group" aria-label={lang === 'pl' ? 'Cel' : 'Goal'}>
                {GOAL_OPTIONS.map(option => (
                  <button
                    key={option.id}
                    type="button"
                    className={onboarding.goal === option.id ? 'is-active' : undefined}
                    aria-pressed={onboarding.goal === option.id}
                    onClick={() => void setGoal(option.id)}
                  >
                    {t(option.labelKey)}
                  </button>
                ))}
              </div>
              <span className="meta-chip">
                {t(`workout.plans.${onboarding.planId}.name`, onboarding.planId)}
              </span>
            </div>
          )}
        </div>

        <div className="nutrition-overview-grid">
          <div className={`nutrition-main-ring${overLimit ? ' is-over' : ''}`}>
            <ProgressRing
              size={250}
              stroke={14}
              progress={foodPercent}
              color={overLimit ? 'var(--danger)' : 'var(--accent)'}
              label={`${consumed} / ${tdee} kcal`}
              className="nutrition-calorie-ring"
            >
              <span className="nutrition-ring-remaining stat-display">
                {Math.max(tdee - consumed, 0)}
              </span>
              <span className="nutrition-ring-label">
                {lang === 'pl' ? 'pozostało kcal' : 'kcal remaining'}
              </span>
              <span className="nutrition-ring-sub">{consumed} / {tdee}</span>
            </ProgressRing>
            <div className="nutrition-ring-meta">
              <span><Flame size={13} /> {consumed} kcal</span>
              <span>{foodPercent}%</span>
            </div>
            {overLimit && (
              <p className="nutrition-warning">
                {lang === 'pl' ? 'Przekroczono dzienny limit kalorii!' : 'Daily calorie limit exceeded!'}
              </p>
            )}
          </div>

          <div className="nutrition-side">
            <div className="macro-ring-grid">
              <div className="macro-ring-item">
                <ProgressRing
                  size={96}
                  stroke={8}
                  progress={pPercent}
                  color="var(--macro-protein)"
                  label={`${totalProtein} / ${proteinTarget} g ${t('calories.protein')}`}
                >
                  <strong>{Math.max(proteinTarget - totalProtein, 0)}</strong>
                  <span>g</span>
                </ProgressRing>
                <span className="macro-ring-name">{t('calories.protein')}</span>
                <small>{totalProtein} / {proteinTarget} g</small>
              </div>
              <div className="macro-ring-item">
                <ProgressRing
                  size={96}
                  stroke={8}
                  progress={cPercent}
                  color="var(--macro-carbs)"
                  label={`${totalCarbs} / ${carbsTarget} g ${t('calories.carbs')}`}
                >
                  <strong>{Math.max(carbsTarget - totalCarbs, 0)}</strong>
                  <span>g</span>
                </ProgressRing>
                <span className="macro-ring-name">{t('calories.carbs')}</span>
                <small>{totalCarbs} / {carbsTarget} g</small>
              </div>
              <div className="macro-ring-item">
                <ProgressRing
                  size={96}
                  stroke={8}
                  progress={fPercent}
                  color="var(--macro-fat)"
                  label={`${totalFat} / ${fatTarget} g ${t('calories.fats')}`}
                >
                  <strong>{Math.max(fatTarget - totalFat, 0)}</strong>
                  <span>g</span>
                </ProgressRing>
                <span className="macro-ring-name">{t('calories.fats')}</span>
                <small>{totalFat} / {fatTarget} g</small>
              </div>
            </div>

            <WaterTracker userId={user.id} weight={user.weight} />
          </div>
        </div>
      </section>

      <MealSuggestCard />
      <MealWeekCard />

      {/* Quick Add Presets */}
      <section className="card" style={{ padding: '20px', marginBottom: '24px' }}>
        <h3 className="card-title">
          <Sparkles size={18} color="var(--accent)" />
          {t('calories.quickTemplates')}
        </h3>
        <div className="quick-meal-list">
          <button className="quick-meal" onClick={() => quickAddMeal('Śniadanie Siłacza (Jajka + Chleb)', 'Power Breakfast (Eggs + Bread)', 396, 23, 34, 15)}>
            <span className="quick-meal-name">
              {t('calories.breakfast')}
              <small>{lang === 'pl' ? 'Jajka + Chleb' : 'Eggs + Bread'}</small>
            </span>
            <span className="quick-meal-kcal stat-display">396 <small>kcal</small><em>23g P</em></span>
          </button>
          <button className="quick-meal" onClick={() => quickAddMeal('Obiad Gladiatora (Kurczak + Ryż)', 'Gladiator Lunch (Chicken + Rice)', 696, 53, 80, 15)}>
            <span className="quick-meal-name">
              {t('calories.lunch')}
              <small>{lang === 'pl' ? 'Kurczak + Ryż' : 'Chicken + Rice'}</small>
            </span>
            <span className="quick-meal-kcal stat-display">696 <small>kcal</small><em>53g P</em></span>
          </button>
          <button className="quick-meal" onClick={() => quickAddMeal('Białkowy Shake (Skyr + Banan + WPC)', 'Protein Shake (Skyr + Banana + WPC)', 338, 38, 44, 2)}>
            <span className="quick-meal-name">
              Shake
              <small>{lang === 'pl' ? 'Skyr + Banan + WPC' : 'Skyr + Banana + WPC'}</small>
            </span>
            <span className="quick-meal-kcal stat-display">338 <small>kcal</small><em>38g P</em></span>
          </button>
        </div>
      </section>

      {/* Advanced Product Search Calculator */}
      <section className="card" style={{ padding: '24px', marginBottom: '24px' }}>
        <h3 className="card-title">
          <Scale size={20} color="var(--accent)" />
          {lang === 'pl' ? 'Wyszukaj i Oblicz Produkt' : 'Search & Calculate Product'}
        </h3>
        
        <div style={{ position: 'relative', marginBottom: '16px' }}>
          <Search size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
          <input 
            type="text" 
            className="input-field" 
            placeholder={t('calories.searchPlaceholder')} 
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            style={{ paddingLeft: '42px', paddingRight: '12px' }}
          />
        </div>

        {searchTerm && !selectedIngredient && (
          <div style={{ background: 'var(--surface-2)', border: '1px solid var(--border-color)', borderRadius: '8px', overflow: 'hidden', marginBottom: '16px' }}>
            {filteredIngredients.length === 0 ? (
              <div style={{ padding: '12px', color: 'var(--text-muted)', fontSize: '14px', textAlign: 'center' }}>
                {lang === 'pl' ? 'Brak wyników w bazie.' : 'No results in database.'}
              </div>
            ) : (
              filteredIngredients.map(ing => (
                <button
                  key={ing.name}
                  onClick={() => {
                    setSelectedIngredient(ing);
                    setSearchTerm(translateIngredientName(ing.name, lang));
                  }}
                  style={{ width: '100%', padding: '12px 16px', background: 'transparent', border: 'none', borderBottom: '1px solid var(--border-color)', color: 'var(--text-primary)', textAlign: 'left', display: 'flex', justifyContent: 'space-between', cursor: 'pointer', transition: 'background 0.2s' }}
                  onMouseOver={e => e.currentTarget.style.background = 'var(--surface-hover)'}
                  onMouseOut={e => e.currentTarget.style.background = 'transparent'}
                >
                  <span>{translateIngredientName(ing.name, lang)}</span>
                  <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
                    {ing.caloriesPer100g} kcal / {lang === 'pl' ? 'B' : 'P'}:{ing.protein}g
                  </span>
                </button>
              ))
            )}
          </div>
        )}

        {selectedIngredient && (
          <div className="animate-fade-in" style={{ padding: '14px', background: 'var(--accent-soft)', border: '1px solid var(--accent-border)', borderRadius: '8px', marginBottom: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{translateIngredientName(selectedIngredient.name, lang)}</span>
              <button 
                onClick={() => { setSelectedIngredient(null); setSearchTerm(''); }}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '12px' }}
              >
                {t('common.cancel')}
              </button>
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
              100g: {selectedIngredient.caloriesPer100g} kcal | {lang === 'pl' ? 'B' : 'P'}: {selectedIngredient.protein}g | {lang === 'pl' ? 'W' : 'C'}: {selectedIngredient.carbs}g | {lang === 'pl' ? 'T' : 'F'}: {selectedIngredient.fat}g
            </div>
          </div>
        )}

        <div style={{ display: 'flex', gap: '12px' }}>
          <input 
            type="number" 
            className="input-field" 
            placeholder={lang === 'pl' ? 'Waga (gram)' : 'Weight (grams)'} 
            value={ingredientWeight} 
            disabled={!selectedIngredient}
            onChange={e => setIngredientWeight(e.target.value)} 
            style={{ flex: 1, padding: '12px' }} 
          />
          <button className="btn btn-primary" onClick={handleAddIngredient} disabled={!selectedIngredient || !ingredientWeight} style={{ padding: '0 24px' }}>
            <Plus size={20} /> {t('calories.add')}
          </button>
        </div>
      </section>

      {/* Custom Meal Input */}
      <section className="card" style={{ padding: '24px', marginBottom: '32px' }}>
        <h3 className="card-title">{t('calories.customProduct')}</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <input 
            type="text" 
            className="input-field" 
            placeholder={lang === 'pl' ? 'Nazwa posiłku (np. Obiad u babci)' : 'Meal name (e.g. Grandma\'s lunch)'} 
            value={customName} 
            onChange={e => setCustomName(e.target.value)} 
            style={{ padding: '12px' }} 
          />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <input 
              type="number" 
              className="input-field" 
              placeholder={t('calories.caloriesPlaceholder')} 
              value={customCalories} 
              onChange={e => setCustomCalories(e.target.value)} 
              style={{ padding: '12px' }} 
            />
            <input 
              type="number" 
              className="input-field" 
              placeholder={`${t('calories.protein')} (g)`} 
              value={customProtein} 
              onChange={e => setCustomProtein(e.target.value)} 
              style={{ padding: '12px' }} 
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <input 
              type="number" 
              className="input-field" 
              placeholder={`${lang === 'pl' ? 'Węglowodany' : 'Carbohydrates'} (g)`} 
              value={customCarbs} 
              onChange={e => setCustomCarbs(e.target.value)} 
              style={{ padding: '12px' }} 
            />
            <input 
              type="number" 
              className="input-field" 
              placeholder={`${t('calories.fats')} (g)`} 
              value={customFat} 
              onChange={e => setCustomFat(e.target.value)} 
              style={{ padding: '12px' }} 
            />
          </div>
          <button className="btn btn-secondary" onClick={handleAddCustomMeal} style={{ width: '100%', marginTop: '4px' }}>
            <Plus size={20} /> {t('calories.addFood')}
          </button>
        </div>
      </section>

      {/* Today's Meals */}
      <section>
        <div className="workout-section-head">
          <div>
            <span className="eyebrow">{t('calories.today')}</span>
            <h3 className="workout-section-title">{t('calories.mealHistory')}</h3>
          </div>
          <span className="count-chip">{consumed} kcal</span>
        </div>
        {!user.meals || user.meals.length === 0 ? (
          <p className="meal-empty">{t('calories.noMeals')}</p>
        ) : (
          <div className="meal-list">
            {user.meals.map((meal) => {
              const m = mealMacros(meal);
              const displayName = getDisplayName(meal.name, lang);
              return (
                <div key={meal.id} className="meal-row">
                  <div className="meal-row-main">
                    <span className="meal-row-name">{displayName}</span>
                    <span className="meal-row-macros">
                      {lang === 'pl' ? `B: ${m.protein}g | W: ${m.carbs}g | T: ${m.fat}g` : `P: ${m.protein}g | C: ${m.carbs}g | F: ${m.fat}g`}
                    </span>
                  </div>
                  <div className="meal-row-side">
                    <span className="meal-row-kcal stat-display">+{meal.calories} <small>kcal</small></span>
                    <button
                      type="button"
                      className="meal-row-remove"
                      onClick={() => handleRemoveMeal(meal.id, meal.calories)}
                      aria-label={t('calories.mealRemoved')}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <BarcodeScanner
        open={showBarcode}
        onClose={() => setShowBarcode(false)}
        onAdd={async (name, calories, macros) => {
          await logMeal(name, calories, macros);
        }}
      />

    </div>
    <Navigation />
    </>
  );
};
