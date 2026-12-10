import { useEffect, useState } from 'react';
import { Cookie, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from '../lib/translations';
import { COOKIE_SETTINGS_EVENT, readCookieConsent, saveCookieConsent } from '../lib/legal';

export const CookieBanner = () => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(() => !readCookieConsent());

  useEffect(() => {
    const openSettings = () => setOpen(true);
    window.addEventListener(COOKIE_SETTINGS_EVENT, openSettings);
    return () => window.removeEventListener(COOKIE_SETTINGS_EVENT, openSettings);
  }, []);

  if (!open) return null;

  const choose = (value: 'all' | 'essential') => {
    saveCookieConsent(value);
    setOpen(false);
  };

  return (
    <section className="cookie-banner" role="region" aria-label={t('legal.bannerTitle')}>
      <div className="cookie-banner-icon" aria-hidden="true">
        <Cookie size={20} />
      </div>
      <div className="cookie-banner-copy">
        <strong>{t('legal.bannerTitle')}</strong>
        <p>{t('legal.bannerText')}</p>
        <p className="cookie-banner-links">
          <ShieldCheck size={12} />
          <Link to="/cookies">{t('legal.cookiesLink')}</Link>
          <span aria-hidden="true">·</span>
          <Link to="/privacy">{t('legal.privacyLink')}</Link>
        </p>
      </div>
      <div className="cookie-banner-actions">
        <button type="button" className="btn btn-ghost" onClick={() => choose('essential')}>
          {t('legal.bannerEssential')}
        </button>
        <button type="button" className="btn btn-primary" onClick={() => choose('all')}>
          {t('legal.bannerAccept')}
        </button>
      </div>
    </section>
  );
};
