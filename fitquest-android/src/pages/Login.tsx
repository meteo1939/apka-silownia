import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { Dumbbell, User, Ruler, Weight, Mail, Lock, ShieldCheck, Flame, Swords } from 'lucide-react';
import { useTranslation } from '../lib/translations';
import { LegalLinks } from '../components/LegalLinks';

export const AuthBrand = () => {
  const { t } = useTranslation();

  return (
    <aside className="auth-brand">
      <div className="auth-brand-top">
        <span className="auth-mark"><Dumbbell size={20} /></span>
        <span className="auth-wordmark">FitQuest</span>
      </div>

      <div className="auth-brand-body">
        <span className="eyebrow">{t('login.brandEyebrow')}</span>
        <h2 className="auth-brand-title">{t('login.brandTitle')}</h2>
        <p className="auth-brand-desc">{t('login.brandDesc')}</p>
      </div>

      <ul className="auth-features">
        <li><Dumbbell size={15} /> {t('login.featureTraining')}</li>
        <li><Flame size={15} /> {t('login.featureProgress')}</li>
        <li><Swords size={15} /> {t('login.featureArena')}</li>
      </ul>
    </aside>
  );
};

export const Login = () => {
  const { t } = useTranslation();
  const [isLogin, setIsLogin] = useState(true);
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [username, setUsername] = useState('');
  const [height, setHeight] = useState('175');
  const [weight, setWeight] = useState('70');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [resetMessage, setResetMessage] = useState('');
  const [resetSentTo, setResetSentTo] = useState('');
  const [resetError, setResetError] = useState('');

  const login = useAuthStore(state => state.login);
  const register = useAuthStore(state => state.register);
  const requestPasswordReset = useAuthStore(state => state.requestPasswordReset);

  const handleForgotPassword = async () => {
    setResetMessage('');
    setResetSentTo('');
    setResetError('');
    if (!email.trim()) {
      setResetError(t('login.resetNeedsEmail'));
      return;
    }
    setIsSubmitting(true);
    const res = await requestPasswordReset(email.trim());
    setIsSubmitting(false);
    if (res.success) {
      setResetMessage(t('login.resetSent'));
      setResetSentTo(email.trim());
    } else {
      setResetError(res.error || t('login.resetError'));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);
    
    if (isLogin) {
      const res = await login(email, password);
      if (!res.success) {
        setErrorMsg(res.error || t('login.errorInvalidCredentials', 'Nieprawidłowy adres E-mail lub Hasło!'));
      }
    } else {
      if (password !== confirmPassword) {
        setErrorMsg(t('login.errorPasswordMismatch'));
        setIsSubmitting(false);
        return;
      }
      if (!acceptTerms) {
        setErrorMsg(t('login.errorTermsRequired'));
        setIsSubmitting(false);
        return;
      }
      if (email && password && username && height && weight) {
        const res = await register(email, password, username, Number(height), Number(weight));
        if (!res.success) {
          setErrorMsg(res.error || t('login.errorRegistration'));
        } else {
          setEmailSent(true);
        }
      }
    }
    setIsSubmitting(false);
  };

  // Email confirmation success screen
  if (emailSent) {
    return (
      <div className="container auth-page page-transition">
        <div className="auth-shell">
          <AuthBrand />

          <div className="card animate-fade-in auth-card">
            <div className="auth-success-icon">
              <Mail size={30} />
            </div>

            <span className="eyebrow">FitQuest</span>
            <h2 className="auth-title">{t('login.successTitle')}</h2>
            <p className="auth-subtitle">{t('login.successDesc')}</p>

            <p className="auth-email-chip">{email}</p>

            <p className="auth-success-note">{t('login.successNotice')}</p>
            <p className="auth-success-note auth-success-spam">{t('login.successNoticeSpam')}</p>

            <button
              onClick={() => { setEmailSent(false); setIsLogin(true); }}
              className="btn btn-secondary"
              style={{ width: '100%' }}
            >
              {t('login.successBack')}
            </button>
          </div>

          <LegalLinks />
        </div>
      </div>
    );
  }

  return (
    <div className="container auth-page page-transition">
      <div className="auth-shell">
        <AuthBrand />

        <div className="card animate-fade-in auth-card">
          <span className="eyebrow">{isLogin ? t('login.tabLogin') : t('login.tabRegister')}</span>
          <h1 className="auth-title">{isLogin ? t('login.titleLogin') : t('login.titleRegister')}</h1>
          <p className="auth-subtitle">{t('login.desc')}</p>
          
          <div className="segmented" style={{ marginBottom: '24px' }}>
              <button type="button" className={isLogin ? 'is-active' : ''} onClick={() => { setIsLogin(true); setErrorMsg(''); setResetMessage(''); setResetError(''); }}>{t('login.tabLogin')}</button>
              <button type="button" className={!isLogin ? 'is-active' : ''} onClick={() => { setIsLogin(false); setErrorMsg(''); setResetMessage(''); setResetError(''); }}>{t('login.tabRegister')}</button>
          </div>


          {errorMsg && (
              <div className="auth-error" role="alert">
                 {errorMsg}
              </div>
          )}
          {resetError && (
              <div className="auth-error" role="alert">
                 {resetError}
              </div>
          )}
          {resetMessage && (
              <div className="auth-info" role="status">
                 <span>{resetMessage}</span>
                 {resetSentTo && (
                   <span className="auth-reset-hint">
                     {t('login.resetSentHint').replace('{email}', resetSentTo)}
                   </span>
                 )}
              </div>
          )}

          <form onSubmit={handleSubmit}>
            
            <div className="auth-field">
              <label className="label" htmlFor="auth-email">{t('login.email')}</label>
              <div className="auth-input-wrap">
                <Mail size={18} className="auth-input-icon" aria-hidden="true" />
                <input id="auth-email" name="email" type="email" autoComplete="email" className="input-field auth-input" placeholder="gladiator@fitquest.com" value={email} onChange={e => setEmail(e.target.value)} required />
              </div>
            </div>

            <div className="auth-field">
              <div className="auth-label-row">
                <label className="label" htmlFor="auth-password">{t('login.password')}</label>
                {isLogin && (
                  <button
                    type="button"
                    className="auth-forgot"
                    onClick={handleForgotPassword}
                    disabled={isSubmitting}
                  >
                    {t('login.forgotPassword')}
                  </button>
                )}
              </div>
              <div className="auth-input-wrap">
                <Lock size={18} className="auth-input-icon" aria-hidden="true" />
                <input id="auth-password" name="password" type="password" autoComplete={isLogin ? 'current-password' : 'new-password'} className="input-field auth-input" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} />
              </div>
            </div>

            {!isLogin && (
              <>
                <div className="auth-field">
                  <label className="label" htmlFor="auth-confirm-password">{t('login.repeatPassword')}</label>
                  <div className="auth-input-wrap">
                    <ShieldCheck size={18} className="auth-input-icon" aria-hidden="true" />
                    <input id="auth-confirm-password" name="confirm-password" type="password" autoComplete="new-password" className="input-field auth-input" placeholder="••••••••" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required minLength={6} />
                  </div>
                </div>

                <div className="auth-field">
                  <label className="label" htmlFor="auth-username">{t('login.usernameLabel')}</label>
                  <div className="auth-input-wrap">
                    <User size={18} className="auth-input-icon" aria-hidden="true" />
                    <input id="auth-username" name="username" type="text" autoComplete="nickname" className="input-field auth-input" placeholder={t('login.username')} value={username} onChange={e => setUsername(e.target.value)} required />
                  </div>
                </div>

                <div className="auth-field auth-field-row">
                  <div style={{ flex: 1 }}>
                    <label className="label" htmlFor="auth-height">{t('login.height')}</label>
                    <div className="auth-input-wrap">
                      <Ruler size={18} className="auth-input-icon" aria-hidden="true" />
                      <input id="auth-height" name="height" type="number" inputMode="numeric" autoComplete="off" className="input-field auth-input" value={height} onChange={e => setHeight(e.target.value)} required min={100} max={250} />
                    </div>
                  </div>
                  <div style={{ flex: 1 }}>
                    <label className="label" htmlFor="auth-weight">{t('login.weight')}</label>
                    <div className="auth-input-wrap">
                      <Weight size={18} className="auth-input-icon" aria-hidden="true" />
                      <input id="auth-weight" name="weight" type="number" inputMode="decimal" autoComplete="off" className="input-field auth-input" value={weight} onChange={e => setWeight(e.target.value)} required min={30} max={300} />
                    </div>
                  </div>
                </div>

                 <div className="auth-terms">
                    <input type="checkbox" id="terms" checked={acceptTerms} onChange={e => setAcceptTerms(e.target.checked)} required />
                    <label htmlFor="terms">
                       {t('login.termsText')} <span>*</span>
                    </label>
                 </div>
                 <div className="auth-terms-links">
                   <Link to="/terms">{t('legal.termsLink')}</Link>
                   <span aria-hidden="true">·</span>
                   <Link to="/privacy">{t('legal.privacyLink')}</Link>
                 </div>
              </>
            )}

            <button type="submit" className="btn btn-primary auth-submit" disabled={isSubmitting}>
              {isSubmitting ? t('common.loading') : (isLogin ? t('login.btnSubmitLogin') : t('login.btnSubmitRegister'))}
            </button>
          </form>
        </div>

        <LegalLinks />
      </div>
    </div>
  );
};
