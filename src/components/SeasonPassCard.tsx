import { Coins, Crown, Gift, Lock, Sparkles, Star, Trophy } from 'lucide-react';
import { useState } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { useTranslation } from '../lib/translations';
import { useToast } from './toastContext';
import { getSeasonReward, getSeasonState, seasonLabel } from '../lib/gamification/season';
import type { GameCardProps } from './DailyBonusCard';

export const SeasonPassCard = ({ className = '', order }: GameCardProps) => {
  const { t, lang } = useTranslation();
  const user = useAuthStore(state => state.user);
  const gamification = useAuthStore(state => state.gamification);
  const workoutLogs = useAuthStore(state => state.workoutLogs);
  const claimSeasonRewards = useAuthStore(state => state.claimSeasonRewards);
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  if (!user) return null;

  const locale = lang === 'en' ? 'en' : 'pl';
  const season = getSeasonState(workoutLogs, gamification.season);
  const progress = season.xpForNextLevel > 0
    ? Math.min(100, Math.round((season.xpIntoLevel / season.xpForNextLevel) * 100))
    : 100;
  const claimable = season.claimable.length;
  const nextMilestone = season.rewards.find(
    reward => reward.isMilestone && reward.level > season.level
  );

  const handleClaim = async () => {
    setBusy(true);
    const result = await claimSeasonRewards();
    setBusy(false);
    if (!result) return;
    toast({
      text: `${t('gamification.seasonClaimed')} +${result.coins} ${t('gamification.gold')}`
        + (result.items.length ? ` · ${result.items.length} × ${t('gamification.chest')}` : ''),
      tone: 'success',
    });
  };

  return (
    <section className={`card game-card season-card ${className}`.trim()} style={{ order }} aria-labelledby="season-title">
      <div className="game-head">
        <div className="game-heading">
          <span className="game-icon" aria-hidden="true"><Crown size={19} /></span>
          <div>
            <span className="eyebrow">{t('gamification.seasonEyebrow')}</span>
            <h3 id="season-title" className="game-title">
              {t('gamification.seasonTitle')} · {seasonLabel(season.seasonId, locale)}
            </h3>
          </div>
        </div>
        <span className="game-badge">
          <Star size={12} /> {t('gamification.seasonLevel')} {season.level}/30
        </span>
      </div>

      <div className="season-progress">
        <div className="season-progress-head">
          <span>
            {season.xp.toLocaleString(locale)} XP
            {season.level < 30 && ` · ${t('gamification.seasonToNext')} ${Math.max(0, season.xpForNextLevel - season.xpIntoLevel)} XP`}
          </span>
          <span>{t('gamification.seasonRewardHint')}</span>
        </div>
        <div className="season-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
          <span style={{ width: `${progress}%` }} />
        </div>
      </div>

      <div className="season-track" role="list" aria-label={t('gamification.seasonTrack')}>
        {season.rewards.map(reward => {
          const claimed = season.claimed.includes(reward.level);
          const unlocked = season.level >= reward.level;
          return (
            <div
              key={reward.level}
              role="listitem"
              className={`season-node${claimed ? ' is-claimed' : ''}${unlocked ? ' is-unlocked' : ''}${reward.isMilestone ? ' is-milestone' : ''}`}
              title={`${t('gamification.seasonLevel')} ${reward.level}`}
            >
              <span className="season-node-level">{reward.level}</span>
              {reward.chest
                ? <Gift size={12} />
                : reward.level === 30
                  ? <Trophy size={12} />
                  : <Coins size={11} />}
            </div>
          );
        })}
      </div>

      <div className="season-actions">
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => void handleClaim()}
          disabled={busy || claimable === 0}
        >
          {claimable > 0 ? <Sparkles size={15} /> : <Lock size={15} />}
          {claimable > 0
            ? t('gamification.seasonClaim').replace('{count}', String(claimable))
            : t('gamification.seasonNothing')}
        </button>
        {nextMilestone && (
          <span className="game-badge">
            <Gift size={12} />
            {t('gamification.seasonNextChest').replace('{level}', String(nextMilestone.level))}
            {' · '}
            {getSeasonReward(nextMilestone.level).coins} {t('gamification.gold')}
          </span>
        )}
      </div>

      <p className="game-privacy">
        <Trophy size={13} />
        {t('gamification.seasonNote')}
      </p>
    </section>
  );
};
