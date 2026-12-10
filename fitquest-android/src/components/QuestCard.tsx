import { CheckCircle2, Coins, Gift, ListChecks, Lock, Sparkles, Target, Zap } from 'lucide-react';
import { useState } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { useTranslation, translateItemName } from '../lib/translations';
import { useToast } from './toastContext';
import {
  WEEKLY_CHEST_ID,
  getWeekQuestStatus,
  isWeeklyChestReady,
  weeklyResetLabel,
} from '../lib/gamification/quests';
import type { GameCardProps } from './DailyBonusCard';

export const QuestCard = ({ className = '', order }: GameCardProps) => {
  const { t, lang } = useTranslation();
  const user = useAuthStore(state => state.user);
  const gamification = useAuthStore(state => state.gamification);
  const workoutLogs = useAuthStore(state => state.workoutLogs);
  const claimQuest = useAuthStore(state => state.claimQuest);
  const claimWeeklyChest = useAuthStore(state => state.claimWeeklyChest);
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);

  if (!user) return null;

  const locale = lang === 'en' ? 'en' : 'pl';
  const statuses = getWeekQuestStatus(
    gamification.quests.weekStart,
    workoutLogs,
    gamification.quests.claimed,
    user.streak,
    locale
  );
  const completed = statuses.filter(status => status.done).length;
  const chestReady = isWeeklyChestReady(statuses, gamification.quests.claimed);

  const handleClaim = async (questId: string) => {
    setBusy(questId);
    const result = await claimQuest(questId);
    setBusy(null);
    if (!result) return;
    toast({
      text: `${t('gamification.questClaimed')} +${result.coins} ${t('gamification.gold')} · +${result.xp} EXP`,
      tone: 'success',
    });
  };

  const handleChest = async () => {
    setBusy(WEEKLY_CHEST_ID);
    const item = await claimWeeklyChest();
    setBusy(null);
    if (!item) return;
    toast({
      text: `${t('gamification.weeklyChestClaimed')} ${translateItemName(item.name, lang)}`,
      tone: 'success',
    });
  };

  return (
    <section className={`card game-card quest-card ${className}`.trim()} style={{ order }} aria-labelledby="quest-title">
      <div className="game-head">
        <div className="game-heading">
          <span className="game-icon" aria-hidden="true"><ListChecks size={19} /></span>
          <div>
            <span className="eyebrow">{t('gamification.questEyebrow')}</span>
            <h3 id="quest-title" className="game-title">{t('gamification.questTitle')}</h3>
          </div>
        </div>
        <span className="game-badge">
          {completed}/3 · {weeklyResetLabel(gamification.quests.weekStart, locale)}
        </span>
      </div>

      <div className="quest-list">
        {statuses.map(status => {
          const ratio = Math.min(100, Math.round((status.progress / status.quest.target) * 100));
          return (
            <div key={status.quest.id} className={`quest-row${status.done ? ' is-done' : ''}`}>
              <div className="quest-main">
                <div className="quest-copy">
                  <span className="quest-label">{status.quest.label[locale]}</span>
                  <span className="quest-desc">{status.quest.desc[locale]}</span>
                </div>
                <span className="quest-reward">
                  <Coins size={12} /> {status.quest.coins}
                  <span className="quest-reward-xp">+{status.quest.xp} EXP</span>
                </span>
              </div>

              <div className="quest-progress-row">
                <div
                  className="quest-bar"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={status.quest.target}
                  aria-valuenow={status.progress}
                  aria-label={status.quest.label[locale]}
                >
                  <span style={{ width: `${ratio}%` }} />
                </div>
                <span className="quest-count">
                  {status.progress}/{status.quest.target}
                </span>
                {status.claimed ? (
                  <span className="quest-state is-claimed"><CheckCircle2 size={14} /> {t('gamification.questDone')}</span>
                ) : status.claimable ? (
                  <button
                    type="button"
                    className="btn btn-primary quest-claim"
                    onClick={() => void handleClaim(status.quest.id)}
                    disabled={busy !== null}
                  >
                    {busy === status.quest.id ? t('common.loading') : t('gamification.questClaim')}
                  </button>
                ) : (
                  <span className="quest-state"><Lock size={12} /> {t('gamification.questPending')}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className={`quest-chest${chestReady ? ' is-ready' : ''}`}>
        <div className="quest-chest-copy">
          <Gift size={17} />
          <div>
            <strong>{t('gamification.weeklyChestTitle')}</strong>
            <span>{t('gamification.weeklyChestDesc')}</span>
          </div>
        </div>
        {chestReady ? (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => void handleChest()}
            disabled={busy !== null}
          >
            <Sparkles size={15} /> {t('gamification.weeklyChestClaim')}
          </button>
        ) : (
          <span className="game-badge">
            <Target size={12} /> {t('gamification.weeklyChestProgress').replace('{count}', String(completed))}
          </span>
        )}
      </div>

      <p className="game-privacy">
        <Zap size={13} />
        {t('gamification.questNote')}
      </p>
    </section>
  );
};
