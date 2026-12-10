import { useRegisterSW } from 'virtual:pwa-register/react';
import { Download, X } from 'lucide-react';
import { useTranslation } from '../lib/translations';

export const PwaUpdatePrompt = () => {
  const { t } = useTranslation();
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh) return null;

  return (
    <section className="pwa-update" role="status" aria-live="polite" aria-label={t('pwa.updateTitle')}>
      <span className="pwa-update-icon" aria-hidden="true"><Download size={18} /></span>
      <div className="pwa-update-copy">
        <strong>{t('pwa.updateTitle')}</strong>
        <p>{t('pwa.updateText')}</p>
      </div>
      <div className="pwa-update-actions">
        <button type="button" className="btn btn-primary" onClick={() => void updateServiceWorker(true)}>
          {t('pwa.reload')}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => setNeedRefresh(false)} aria-label={t('pwa.later')}>
          <X size={14} />
        </button>
      </div>
    </section>
  );
};
