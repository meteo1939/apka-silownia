import { CheckCircle2, Coins, Copy, Swords, UserPlus, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { useTranslation } from '../lib/translations';
import { useToast } from './toastContext';
import { CHALLENGE_COINS_REWARD, CHALLENGE_TARGETS, challengeShareText } from '../lib/gamification/challenges';
import type { GameCardProps } from './DailyBonusCard';
import type { Duel } from '../lib/duels';

const errorKey = (error: string | undefined): string => {
  if (error === 'opponent_not_found') return 'duel.opponentNotFound';
  if (error === 'cannot_challenge_self') return 'duel.cannotChallengeSelf';
  if (error === 'target_not_reached') return 'duel.targetNotReached';
  return 'duel.genericError';
};

export const ChallengeCard = ({ className = '', order }: GameCardProps) => {
  const { t, lang } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore(state => state.user);
  const duels = useAuthStore(state => state.duels);
  const duelsLoading = useAuthStore(state => state.duelsLoading);
  const loadDuels = useAuthStore(state => state.loadDuels);
  const sendDuel = useAuthStore(state => state.sendDuel);
  const respondDuel = useAuthStore(state => state.respondDuel);
  const claimDuel = useAuthStore(state => state.claimDuel);
  const toast = useToast();

  const friends = user?.friends || [];
  const [friend, setFriend] = useState(friends[0] || '');
  const [target, setTarget] = useState<number>(CHALLENGE_TARGETS[1]);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    void loadDuels();
  }, [loadDuels]);

  if (!user) return null;

  const locale = lang === 'en' ? 'en' : 'pl';
  const visible = duels.slice(0, 4);

  const handleCreate = async () => {
    if (!friend) return;
    setBusy('create');
    const result = await sendDuel(friend, target);
    setBusy(null);
    toast({
      text: result.ok ? t('duel.created') : t(errorKey(result.error)),
      tone: result.ok ? 'success' : 'error',
    });
  };

  const handleRespond = async (duel: Duel, accept: boolean) => {
    setBusy(duel.id);
    const result = await respondDuel(duel.id, accept);
    setBusy(null);
    toast({
      text: result.ok
        ? t(accept ? 'duel.accepted' : 'duel.declined')
        : t(errorKey(result.error)),
      tone: result.ok ? 'success' : 'error',
    });
  };

  const handleClaim = async (duel: Duel) => {
    setBusy(duel.id);
    const result = await claimDuel(duel.id);
    setBusy(null);
    toast({
      text: result.ok ? t('duel.claimed') : t(errorKey(result.error)),
      tone: result.ok ? 'success' : 'error',
    });
  };

  const handleShare = async (duel: Duel) => {
    const rival = duel.challenger_id === user.id ? duel.opponent_username : duel.challenger_username;
    const text = challengeShareText(user.username, rival, duel.target, locale);
    try {
      await navigator.clipboard.writeText(text);
      toast({ text: t('duel.copied'), tone: 'success' });
    } catch {
      toast({ text, tone: 'info' });
    }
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
          <span className="quest-reward-xp">+{t('duel.xpReward')}</span>
        </span>
      </div>

      {duelsLoading && duels.length === 0 && <p className="duel-hint">{t('duel.loading')}</p>}

      {visible.length > 0 && (
        <div className="duel-list">
          {visible.map(duel => {
            const isChallenger = duel.challenger_id === user.id;
            const rival = isChallenger ? duel.opponent_username : duel.challenger_username;
            const mine = isChallenger ? duel.challenger_workouts : duel.opponent_workouts;
            const theirs = isChallenger ? duel.opponent_workouts : duel.challenger_workouts;
            const ratio = Math.min(100, Math.round((mine / duel.target) * 100));
            const canClaim = duel.status === 'accepted' && mine >= duel.target;

            return (
              <article key={duel.id} className={`duel-row is-${duel.status}`}>
                <div className="duel-row-head">
                  <strong>{user.username} <span>vs</span> {rival}</strong>
                  <span className={`duel-status is-${duel.status}`}>{t(`duel.status.${duel.status}`)}</span>
                </div>

                {duel.status === 'pending' && !isChallenger && (
                  <div className="duel-actions">
                    <button type="button" className="btn btn-primary" onClick={() => void handleRespond(duel, true)} disabled={busy !== null}>
                      {t('duel.accept')}
                    </button>
                    <button type="button" className="btn btn-ghost" onClick={() => void handleRespond(duel, false)} disabled={busy !== null}>
                      {t('duel.decline')}
                    </button>
                  </div>
                )}

                {duel.status === 'pending' && isChallenger && (
                  <p className="duel-hint">{t('duel.waiting')}</p>
                )}

                {(duel.status === 'accepted' || duel.status === 'completed') && (
                  <>
                    <div className="duel-progress">
                      <div className="duel-progress-head">
                        <span>{t('duel.you')}: {mine}/{duel.target}</span>
                        <span>{rival}: {theirs}/{duel.target}</span>
                      </div>
                      <div className="quest-bar" role="progressbar" aria-valuemin={0} aria-valuemax={duel.target} aria-valuenow={mine}>
                        <span style={{ width: `${ratio}%` }} />
                      </div>
                    </div>
                    <div className="duel-actions">
                      {canClaim && (
                        <button type="button" className="btn btn-primary" onClick={() => void handleClaim(duel)} disabled={busy !== null}>
                          <CheckCircle2 size={14} /> {t('duel.claim')}
                        </button>
                      )}
                      <button type="button" className="btn btn-secondary" onClick={() => void handleShare(duel)}>
                        <Copy size={14} /> {t('duel.copy')}
                      </button>
                      {duel.status === 'completed' && duel.winner_id && (
                        <span className="duel-winner">
                          <Zap size={13} /> {duel.winner_id === user.id ? t('duel.youWon') : t('duel.rivalWon')}
                        </span>
                      )}
                    </div>
                  </>
                )}
              </article>
            );
          })}
        </div>
      )}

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
          <button type="button" className="btn btn-primary" onClick={() => void handleCreate()} disabled={busy !== null}>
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

      <p className="game-privacy">
        <Swords size={13} />
        {t('duel.note')}
      </p>
    </section>
  );
};
