import { Link } from 'react-router-dom';
import { useTranslation } from '../lib/translations';

export const LegalLinks = ({ compact = false }: { compact?: boolean }) => {
  const { t } = useTranslation();

  return (
    <nav className={`legal-links${compact ? ' is-compact' : ''}`} aria-label={t('legal.linksLabel')}>
      <Link to="/privacy">{t('legal.privacyLink')}</Link>
      <span aria-hidden="true">·</span>
      <Link to="/cookies">{t('legal.cookiesLink')}</Link>
      <span aria-hidden="true">·</span>
      <Link to="/terms">{t('legal.termsLink')}</Link>
    </nav>
  );
};
