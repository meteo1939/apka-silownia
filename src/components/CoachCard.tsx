import { useMemo, useState } from 'react';
import { AlertTriangle, RefreshCw, ShieldCheck, Sparkles } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useTranslation } from '../lib/translations';
import { buildWeeklyReview } from '../lib/coach/weeklyReview';
import { requestCoachInsight } from '../lib/ai/aiClient';
import { AI_DAILY_LIMIT } from '../lib/ai/limits';
import type { CoachContext, CoachInsight } from '../lib/coach/types';
import { useToast } from './toastContext';

interface CoachCardProps {
  context: CoachContext;
}

export const CoachCard = ({ context }: CoachCardProps) => {
  const { t } = useTranslation();
  const user = useAuthStore(state => state.user);
  const updateProfile = useAuthStore(state => state.updateProfile);
  const toast = useToast();

  const localInsight = useMemo(() => buildWeeklyReview(context), [context]);
  const contextKey = useMemo(() => JSON.stringify(context), [context]);
  const [aiResult, setAiResult] = useState<{ key: string; insight: CoachInsight; cached: boolean } | null>(null);
  const [errorState, setErrorState] = useState<{ key: string; message: string } | null>(null);
  const [remainingState, setRemainingState] = useState<{ key: string; value?: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [enabling, setEnabling] = useState(false);
  const [showConsent, setShowConsent] = useState(false);

  const aiEnabled = user?.aiEnabled === true;
  const aiInsight = aiResult?.key === contextKey ? aiResult.insight : null;
  const cached = aiResult?.key === contextKey ? aiResult.cached : false;
  const error = errorState?.key === contextKey ? errorState.message : null;
  const remaining = remainingState?.key === contextKey ? remainingState.value : undefined;
  const display: CoachInsight = aiInsight
    ? { ...aiInsight, warning: aiInsight.warning ?? localInsight.warning }
    : localInsight;

  const runAiRequest = async () => {
    const requestKey = contextKey;
    setLoading(true);
    setErrorState(null);
    const result = await requestCoachInsight(context);
    setLoading(false);

    if (result.ok) {
      setAiResult({ key: requestKey, insight: result.insight, cached: result.cached });
      if (result.remaining !== undefined) {
        setRemainingState({ key: requestKey, value: result.remaining });
      }
      return;
    }

    if (result.remaining !== undefined) {
      setRemainingState({ key: requestKey, value: result.remaining });
    }

    if (result.reason === 'consent') {
      setShowConsent(true);
      return;
    }

    const message = result.reason === 'quota'
      ? t('dashboard.coachQuotaExceeded')
      : result.reason === 'invalid'
        ? t('dashboard.coachInvalid')
        : t('dashboard.coachError');
    setErrorState({ key: requestKey, message });
  };

  const handleAskAi = () => {
    if (!aiEnabled) {
      setShowConsent(true);
      return;
    }
    void runAiRequest();
  };

  const handleEnable = async () => {
    setEnabling(true);
    await updateProfile({
      aiEnabled: true,
      aiConsentAt: new Date().toISOString(),
    });
    setEnabling(false);
    setShowConsent(false);
    toast({ text: t('dashboard.coachAiOn'), tone: 'success' });
    await runAiRequest();
  };

  const handleDisable = async () => {
    await updateProfile({ aiEnabled: false });
    setAiResult(null);
    setErrorState(null);
    setRemainingState(null);
    toast({ text: t('dashboard.coachAiOff'), tone: 'success' });
  };

  const badge = aiInsight
    ? cached
      ? t('dashboard.coachCachedBadge')
      : t('dashboard.coachAiBadge')
    : t('dashboard.coachLocalBadge');

  const used = Math.max(0, AI_DAILY_LIMIT - (remaining ?? AI_DAILY_LIMIT));

  return (
    <section className="card coach-card dashboard-full" aria-labelledby="coach-title">
      <div className="coach-head">
        <div className="coach-heading">
          <span className="coach-icon" aria-hidden="true">
            <Sparkles size={19} />
          </span>
          <div>
            <span className="eyebrow coach-eyebrow">
              {t('dashboard.coachEyebrow')} · {t('dashboard.coachWeek').replace('{week}', context.weekKey)}
            </span>
            <h3 id="coach-title" className="coach-title">{t('dashboard.coachTitle')}</h3>
          </div>
        </div>
        <span className={`badge${aiInsight ? ' badge-accent' : ''}`}>{badge}</span>
      </div>

      <h4 className="coach-headline">{display.headline}</h4>
      <p className="coach-summary">{display.summary}</p>

      <div className="coach-actions">
        <span className="coach-actions-label">{t('dashboard.coachActions')}</span>
        <ol>
          {display.actions.map((action, index) => (
            <li key={`${index}-${action.slice(0, 24)}`}>{action}</li>
          ))}
        </ol>
      </div>

      {display.warning && (
        <p className="coach-warning">
          <AlertTriangle size={13} />
          <span>{display.warning}</span>
        </p>
      )}

      {showConsent && (
        <div className="coach-consent" role="region" aria-label={t('dashboard.coachConsentTitle')}>
          <h4>{t('dashboard.coachConsentTitle')}</h4>
          <p>{t('dashboard.coachConsentText')}</p>
          <p className="coach-consent-note">{t('dashboard.coachConsentNote')}</p>
          <div className="coach-consent-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void handleEnable()}
              disabled={enabling}
            >
              {enabling ? t('common.loading') : t('dashboard.coachConsentAccept')}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setShowConsent(false)}
              disabled={enabling}
            >
              {t('dashboard.coachConsentCancel')}
            </button>
          </div>
        </div>
      )}

      <div className="coach-footer">
        <span className="coach-privacy">
          <ShieldCheck size={14} />
          <span>{t('dashboard.coachPrivacy')}</span>
        </span>
        <div className="coach-buttons">
          {aiEnabled ? (
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleAskAi}
                disabled={loading}
              >
                <RefreshCw size={14} className={loading ? 'spin' : undefined} />
                {loading ? t('dashboard.coachThinking') : t('dashboard.coachGenerate')}
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => void handleDisable()}
                disabled={loading}
              >
                {t('dashboard.coachDisable')}
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-primary" onClick={handleAskAi}>
              <Sparkles size={14} />
              {t('dashboard.coachEnable')}
            </button>
          )}
        </div>
      </div>

      {aiEnabled && remaining !== undefined && (
        <p className="coach-quota">
          {t('dashboard.coachQuota')
            .replace('{used}', String(used))
            .replace('{limit}', String(AI_DAILY_LIMIT))}
        </p>
      )}

      {error && <p className="coach-error" role="status">{error}</p>}
    </section>
  );
};
