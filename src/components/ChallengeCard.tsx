import { CheckCircle2, Coins, Copy, Swords, UserPlus, Zap } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { useTranslation } from '../lib/translations';
import { useToast } from './toastContext';
import {
  CHALLENGE_COINS_REWARD,
  CHALLENGE_TARGETS,
  CHALLENGE_XP_REWARD,
  challengeShareText,
  getChallengeProgress,
} from '../lib/gamification/challenges';
import type { GameCardProps } from './DailyBonusCard';

export const ChallengeCard = ({ className = '', order }: GameCardProps) => {
  const { t, lang } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore(state => state.user);
  const gamification = useAuthStore(state => state.gamification);
  const workoutLogs = useAuthStore(state => state.workoutLogs);
  const createChallenge = useAuthStore(state => state.createChallenge);
  const claimChallenge = useAuthStore(state => state.claimChallenge);
  const toast = useToast();

  const friends = user?.friends || [];
  const [friend, setFriend] = useState(friends[0] || '');
  const [target, setTarget] = useState<number>(CHALLENGE_TARGETS[1]);
  const [busy, setBusy] = useState(false);

  if (!user) return null;

  const challenge = gamification.challenge;
  const progress = challenge ? getChallengeProgress(workoutLogs, challenge.weekStart) : 0;
  const done = Boolean(challenge && progress >= challenge.target);
  const ratio = challenge ? Math.min(100, Math.round((progress / challenge.target) * 100)) : 0;
  const locale = lang === 'en' ? 'en' : 'pl';

  const handleCreate = async () => {
    if (!friend) return;
    setBusy(true);
    const ok = await createChallenge(friend, target);
    setBusy(false);
    if (ok) toast({ text: t('gamification.challengeCreated'), tone: 'success' });
  };

  const handleShare = async () => {
    if (!challenge) return;
    const text = challengeShareText(user.username, challenge.friend, challenge.target, locale);
    try {
      await navigator.clipboard.writeText(text);
      toast({ text: t('gamification.challengeCopied'), tone: 'success' });
    } catch {
      toast({ text, tone: 'info' });
    }
  };

  const handleClaim = async () => {
    setBusy(true);
    const result = await claimChallenge();
    setBusy(false);
    if (!result) return;
    toast({
      text: `${t('gamification.challengeClaimed')} +${result.coins} ${t('gamification.gold')} · +${result.xp} EXP`,
      tone: 'success',
    });
  };

  return (
    <section className={`card game-card challenge-card ${className}`.trim()} style={{ order }} aria-labelledby="challenge-title">
      <div className="game-head">
        <div className="game-heading">
          <span className="game-icon" aria-hidden="true"><Swords size={19} /></span>
          <div>
            <span className="eyebrow">{t('gamification.challengeEyebrow')}</span>
            <h3 id="challenge-title" className="game-title">{t('gamification.challengeTitle')}</h3>
          </div>
        </div>
        <span className="game-badge">
          <Coins size={12} /> {CHALLENGE_COINS_REWARD}
          <span className="quest-reward-xp">+{CHALLENGE_XP_REWARD} EXP</span>
        </span>
      </div>

      {challenge ? (
        <>
          <div className="challenge-versus">
            <span className="challenge-side">
              <strong>{user.username}</strong>
              <span>{t('gamification.challengeYou')}</span>
            </span>
            <span className="challenge-vs">VS</span>
            <span className="challenge-side is-rival">
              <strong>{challenge.friend}</strong>
              <span>{t('gamification.challengeRival')}</span>
            </span>
          </div>

          <div className="quest-progress-row">
            <div className="quest-bar" role="progressbar" aria-valuemin={0} aria-valuemax={challenge.target} aria-valuenow={progress}>
              <span style={{ width: `${ratio}%` }} />
            </div>
            <span className="quest-count">{progress}/{challenge.target}</span>
            {challenge.claimed ? (
              <span className="quest-state is-claimed"><CheckCircle2 size={14} /> {t('gamification.challengeDone')}</span>
            ) : done ? (
              <button type="button" className="btn btn-primary quest-claim" onClick={() => void handleClaim()} disabled={busy}>
                {t('gamification.challengeClaim')}
              </button>
            ) : (
              <span className="quest-state"><Zap size={12} /> {t('gamification.challengeInProgress')}</span>
            )}
          </div>

          <div className="challenge-actions">
            <button type="button" className="btn btn-secondary" onClick={() => void handleShare()}>
              <Copy size={15} /> {t('gamification.challengeShare')}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => void handleCreate()}
              disabled={busy}
            >
              {t('gamification.challengeNew')}
            </button>
          </div>
        </>
      ) : (
        <>
          {friends.length > 0 ? (
            <div className="challenge-setup">
              <label className="challenge-field">
                <span>{t('gamification.challengeFriend')}</span>
                <select value={friend} onChange={event => setFriend(event.target.value)}>
                  {friends.map(name => <option key={name} value={name}>{name}</option>)}
                </select>
              </label>
              <label className="challenge-field">
                <span>{t('gamification.challengeTarget')}</span>
                <select value={target} onChange={event => setTarget(Number(event.target.value))}>
                  {CHALLENGE_TARGETS.map(value => (
                    <option key={value} value={value}>{value} {t('gamification.workouts')}</option>
                  ))}
                </select>
              </label>
              <button type="button" className="btn btn-primary" onClick={() => void handleCreate()} disabled={busy}>
                <Swords size={15} /> {t('gamification.challengeCreate')}
              </button>
            </div>
          ) : (
            <div className="challenge-empty">
              <p>{t('gamification.challengeNoFriends')}</p>
              <button type="button" className="btn btn-secondary" onClick={() => navigate('/leaderboard')}>
                <UserPlus size={15} /> {t('gamification.challengeAddFriend')}
              </button>
            </div>
          )}
        </>
      )}

      <p className="game-privacy">
        <Swords size={13} />
        {t('gamification.challengeNote')}
      </p>
    </section>
  );
};
