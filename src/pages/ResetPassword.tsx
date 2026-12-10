import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, ShieldCheck, KeyRound } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useAuthStore } from '../store/useAuthStore';
import { useTranslation } from '../lib/translations';
import { AuthBrand } from './Login';
import { LegalLinks } from '../components/LegalLinks';

type ResetStatus = 'checking' | 'ready' | 'invalid' | 'success';

export const ResetPassword = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const updatePassword = useAuthStore(state => state.updatePassword);

  const [status, setStatus] = useState<ResetStatus>(() => {
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    return hashParams.get('error_description') || hashParams.get('error') ? 'invalid' : 'checking';
  });
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (status !== 'checking') return;
    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setStatus(data.session ? 'ready' : 'invalid');
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (event === 'PASSWORD_RECOVERY' || (event === 'SIGNED_IN' && session)) {
        setStatus('ready');
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [status]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMsg('');

    if (password.length < 6) {
      setErrorMsg(t('resetPassword.tooShort'));
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg(t('resetPassword.mismatch'));
      return;
    }

    setIsSubmitting(true);
    const result = await updatePassword(password);
    setIsSubmitting(false);

    if (!result.success) {
      setErrorMsg(result.error || t('common.errorGeneric'));
      return;
    }

    setStatus('success');
    window.setTimeout(() => navigate('/', { replace: true }), 1400);
  };

  return (
    <div className="container auth-page page-transition">
      <div className="auth-shell">
        <AuthBrand />

        <div className="card animate-fade-in auth-card">
          <div className="auth-success-icon">
            <KeyRound size={28} />
          </div>
          <span className="eyebrow">{t('resetPassword.eyebrow')}</span>
          <h1 className="auth-title">{t('resetPassword.title')}</h1>

          {status === 'checking' && (
            <p className="auth-subtitle" role="status">{t('resetPassword.checking')}</p>
          )}

          {status === 'invalid' && (
            <>
              <p className="auth-subtitle">{t('resetPassword.invalid')}</p>
              <Link to="/login" className="btn btn-secondary" style={{ width: '100%' }}>
                {t('resetPassword.back')}
              </Link>
            </>
          )}

          {status === 'success' && (
            <p className="auth-info" role="status">{t('resetPassword.success')}</p>
          )}

          {status === 'ready' && (
            <>
              <p className="auth-subtitle">{t('resetPassword.desc')}</p>

              {errorMsg && (
                <div className="auth-error" role="alert">{errorMsg}</div>
              )}

              <form onSubmit={handleSubmit}>
                <div className="auth-field">
                  <label className="label" htmlFor="reset-password">{t('resetPassword.newPassword')}</label>
                  <div className="auth-input-wrap">
                    <Lock size={18} className="auth-input-icon" aria-hidden="true" />
                    <input
                      id="reset-password"
                      name="new-password"
                      type="password"
                      autoComplete="new-password"
                      className="input-field auth-input"
                      placeholder="••••••••"
                      value={password}
                      onChange={event => setPassword(event.target.value)}
                      minLength={6}
                      required
                    />
                  </div>
                </div>

                <div className="auth-field">
                  <label className="label" htmlFor="reset-password-confirm">{t('resetPassword.repeatPassword')}</label>
                  <div className="auth-input-wrap">
                    <ShieldCheck size={18} className="auth-input-icon" aria-hidden="true" />
                    <input
                      id="reset-password-confirm"
                      name="confirm-password"
                      type="password"
                      autoComplete="new-password"
                      className="input-field auth-input"
                      placeholder="••••••••"
                      value={confirmPassword}
                      onChange={event => setConfirmPassword(event.target.value)}
                      minLength={6}
                      required
                    />
                  </div>
                </div>

                <button type="submit" className="btn btn-primary auth-submit" disabled={isSubmitting}>
                  {isSubmitting ? t('common.loading') : t('resetPassword.submit')}
                </button>
              </form>
            </>
          )}
        </div>

        <LegalLinks />
      </div>
    </div>
  );
};
