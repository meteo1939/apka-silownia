export const LEGAL_VERSION = '1.0';
export const LEGAL_UPDATED = '10 grudnia 2026';
export const LEGAL_CONTROLLER = import.meta.env.VITE_LEGAL_CONTROLLER || '[Imię i nazwisko administratora]';
export const LEGAL_EMAIL = import.meta.env.VITE_LEGAL_EMAIL || '[adres e-mail administratora]';

export const COOKIE_CONSENT_KEY = 'fitquest_cookie_consent_v1';
export const COOKIE_SETTINGS_EVENT = 'fitquest:cookie-settings';
export type CookieConsentValue = 'all' | 'essential';

export const openCookieSettings = (): void => {
  window.dispatchEvent(new Event(COOKIE_SETTINGS_EVENT));
};

export interface CookieConsent {
  version: string;
  value: CookieConsentValue;
  acceptedAt: string;
}

export const readCookieConsent = (): CookieConsent | null => {
  try {
    const raw = localStorage.getItem(COOKIE_CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookieConsent>;
    if (parsed.version !== LEGAL_VERSION) return null;
    if (parsed.value !== 'all' && parsed.value !== 'essential') return null;
    return {
      version: LEGAL_VERSION,
      value: parsed.value,
      acceptedAt: typeof parsed.acceptedAt === 'string' ? parsed.acceptedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
};

export const saveCookieConsent = (value: CookieConsentValue): CookieConsent => {
  const consent: CookieConsent = {
    version: LEGAL_VERSION,
    value,
    acceptedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify(consent));
  } catch {
    // The banner can still close; storage may be unavailable in private mode.
  }
  return consent;
};
