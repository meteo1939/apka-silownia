import { Coins, Flame, Gift, Shield, ShoppingBag, Sparkles, Zap } from 'lucide-react';
import { useState } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { useTranslation, translateItemName } from '../lib/translations';
import { useToast } from './toastContext';
import { DAILY_REWARDS, DAILY_SHIELD_PRICE, getDailyState } from '../lib/gamification/daily';
import { getAchievementTitle } from '../lib/gamification/achievements';

export interface GameCardProps {
  /** Dodatkowe klasy siatki pulpitu (np. dashboard-full). */
  className?: string;
  /** Kolejność w siatce pulpitu. */
  order?: number;
}

const dayLabels = ['Pon', 'Wt', 'Śr', 'Czw', 'Pt', 'Sob', 'Nd'];
const dayLabelsEn = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const DailyBonusCard = ({ className = '', order }: GameCardProps) => {
  const { t, lang } = useTranslation();
  const user = useAuthStore(state => state.user);
  const gamification = useAuthStore(state => state.gamification);
  const claimDailyBonus = useAuthStore(state => state.claimDailyBonus);
  const buyStreakShield = useAuthStore(state => state.buyStreakShield);
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  if (!user) return null;

  const state = getDailyState(gamification.daily);
  const labels = lang === 'en' ? dayLabelsEn : dayLabels;
  const selectedTitle = getAchievementTitle(gamification.title, lang === 'en' ? 'en' : 'pl');

  const handleClaim = async () => {
    setBusy(true);
    const result = await claimDailyBonus();
    setBusy(false);
    if (!result) return;
    const reward = [`+${result.coins} ${t('gamification.gold')}`];
    if (result.xp > 0) reward.push(`+${result.xp} EXP`);
    if (result.shield > 0) reward.push(`+1 ${t('gamification.shield')}`);
    if (result.item) reward.push(translateItemName(result.item.name, lang));
    toast({ text: `${t('gamification.dailyClaimed')} ${reward.join(' · ')}`, tone: 'success' });
  };

  const handleBuyShield = async () => {
    setBusy(true);
    const ok = await buyStreakShield();
    setBusy(false);
    toast({
      text: ok
        ? t('gamification.shieldBought')
        : t('gamification.shieldBuyFailed'),
      tone: ok ? 'success' : 'error',
    });
  };

  return (
    <section className={`card game-card daily-card ${className}`.trim()} style={{ order }} aria-labelledby="daily-title">
      <div className="game-head">
        <div className="game-heading">
          <span className="game-icon" aria-hidden="true"><CalendarGlyph /></span>
          <div>
            <span className="eyebrow">{t('gamification.dailyEyebrow')}</span>
            <h3 id="daily-title" className="game-title">{t('gamification.dailyTitle')}</h3>
          </div>
        </div>
        <span className="game-badge">
          <Flame size={12} /> {user.streak} {user.streak === 1 ? t('gamification.day') : t('gamification.days')}
        </span>
      </div>

      <div className="daily-grid" role="list" aria-label={t('gamification.dailyCycle')}>
        {DAILY_REWARDS.map((reward, index) => {
          const isNext = !state.claimedToday && index === state.nextDayIndex;
          const isDone = state.claimedToday
            ? index <= state.cycleDay
            : index < state.nextDayIndex;
          return (
            <div
              key={reward.day}
              role="listitem"
              className={`daily-cell${isNext ? ' is-next' : ''}${isDone ? ' is-done' : ''}`}
            >
              <span className="daily-day">{labels[index]}</span>
              <span className="daily-reward">
                {reward.chest ? <Gift size={15} /> : reward.shield ? <Shield size={15} /> : <Coins size={15} />}
              </span>
              <span className="daily-amount">
                {reward.chest ? t('gamification.chest') : reward.shield ? `+${reward.shield}` : `+${reward.coins}`}
              </span>
            </div>
          );
        })}
      </div>

      <div className="daily-actions">
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => void handleClaim()}
          disabled={busy || state.claimedToday}
        >
          <Zap size={15} />
          {state.claimedToday ? t('gamification.dailyClaimedShort') : t('gamification.dailyClaim')}
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => void handleBuyShield()}
          disabled={busy || state.shields >= state.maxShields}
        >
          <Shield size={15} />
          {t('gamification.shieldBuy')
            .replace('{price}', String(DAILY_SHIELD_PRICE))
            .replace('{count}', String(state.shields))}
        </button>
      </div>

      <div className="game-footer">
        <span>
          <Shield size={13} /> {t('gamification.shieldsInfo')
            .replace('{count}', String(state.shields))
            .replace('{max}', String(state.maxShields))}
        </span>
        {selectedTitle && (
          <span className="title-inline">
            <Sparkles size={12} /> {selectedTitle}
          </span>
        )}
      </div>

      <p className="game-privacy">
        <ShoppingBag size={13} />
        {t('gamification.dailyNote')}
      </p>
    </section>
  );
};

const CalendarGlyph = () => (
  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <path d="M16 2v4M8 2v4M3 10h18" />
  </svg>
);
