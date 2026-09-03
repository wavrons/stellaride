import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/hooks';
import { signInWithPasskey } from '@/lib/passkey';
import { useRouteTransition } from '@/components/waypoint';
import './Auth.css';

type AuthMode = 'choices' | 'password' | 'signup';
type BusyState = 'passkey' | 'password' | 'signup' | null;

/** Temporary landing. Sends an existing session straight to Day. */
export default function Landing() {
  const { navigateWithTransition } = useRouteTransition();
  const { t } = useTranslation();
  const { user, loading, signIn, signUp } = useAuth();
  const [choicesOpen, setChoicesOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>('choices');
  const [ctaPressed, setCtaPressed] = useState(false);
  const [busy, setBusy] = useState<BusyState>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [invitationCode, setInvitationCode] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loading && user) navigateWithTransition('/day', { replace: true });
  }, [user, loading, navigateWithTransition]);

  const showMode = (mode: AuthMode) => {
    setAuthMode(mode);
    setError('');
  };

  const handlePasskeyLogin = async () => {
    setBusy('passkey');
    setError('');
    const result = await signInWithPasskey();
    setBusy(null);
    if (result.ok) {
      navigateWithTransition('/day', { replace: true });
      return;
    }
    setError(
      result.reason === 'cancelled'
        ? t('auth.passkeyCancelled')
        : result.message || t('auth.passkeyFailed'),
    );
  };

  const handlePasswordLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy('password');
    setError('');
    try {
      await signIn(email.trim(), password);
      navigateWithTransition('/day', { replace: true });
    } catch (err) {
      setError((err as Error).message || t('auth.loginFailed'));
    } finally {
      setBusy(null);
    }
  };

  const handleSignup = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy('signup');
    setError('');
    try {
      await signUp(email.trim(), password, displayName.trim(), invitationCode.trim());
      navigateWithTransition('/day', { replace: true });
    } catch (err) {
      setError((err as Error).message || t('auth.signupFailed'));
    } finally {
      setBusy(null);
    }
  };

  const openChoices = () => {
    setCtaPressed(true);
    window.setTimeout(() => setCtaPressed(false), 180);
    setChoicesOpen(true);
    showMode('choices');
  };

  const closeChoices = () => {
    if (busy) return;
    setChoicesOpen(false);
    showMode('choices');
  };

  const field = (
    id: string,
    label: string,
    value: string,
    onChange: (value: string) => void,
    type = 'text',
    autoComplete?: string,
  ) => (
    <div className="wp-auth__field">
      <label className="wp-auth__label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        className="wp-auth__input"
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete={autoComplete}
        disabled={busy !== null}
        required
      />
    </div>
  );

  return (
    <main className="wp-auth wp-auth--landing">
      <div className="wp-landing__chrome">
        <h1 className="wp-landing__brand" aria-label="Waypoint">
          Waypo
          <span className="wp-landing__i">
            ı<span />
          </span>
          nt
        </h1>
      </div>

      <p className="wp-auth__quote">{t('auth.quote')}</p>

      <div className="wp-landing__footer">
        <button
          className={`wp-auth__cta wp-auth__cta--primary wp-landing__cta ${
            ctaPressed ? 'is-pressed' : ''
          }`}
          type="button"
          onClick={openChoices}
          aria-expanded={choicesOpen}
          aria-controls="wp-landing-options"
          disabled={busy !== null}
        >
          {t('auth.bonVoyage')}
        </button>
      </div>

      {choicesOpen && (
        <div className="wp-landing-sheet" role="dialog" aria-modal="true" aria-label="Login options">
          <button
            className="wp-landing-sheet__backdrop"
            type="button"
            aria-label="Close login options"
            onClick={closeChoices}
          />
          <section className="wp-landing-sheet__panel" id="wp-landing-options">
            <div className="wp-landing-sheet__grabber" aria-hidden="true" />

            {authMode === 'choices' && (
              <>
                <div className="wp-auth__choices">
                  <button
                    className="wp-auth__choice"
                    type="button"
                    onClick={handlePasskeyLogin}
                    disabled={busy !== null}
                  >
                    {busy === 'passkey' ? t('auth.passkeyBusy') : t('auth.passkeyLogin')}
                  </button>
                  <button
                    className="wp-auth__choice"
                    type="button"
                    onClick={() => showMode('password')}
                    disabled={busy !== null}
                  >
                    {t('auth.passwordLogin')}
                  </button>
                </div>
                <button className="wp-auth__alt" type="button" onClick={() => showMode('signup')}>
                  {t('auth.signupLink')}
                </button>
              </>
            )}

            {authMode === 'password' && (
              <form className="wp-auth__form wp-landing-sheet__form" onSubmit={handlePasswordLogin}>
                {field('landing-login-email', t('auth.email'), email, setEmail, 'email', 'username')}
                {field(
                  'landing-login-password',
                  t('auth.password'),
                  password,
                  setPassword,
                  'password',
                  'current-password webauthn',
                )}
                {error && <p className="wp-auth__error">{error}</p>}
                <button className="wp-auth__submit" type="submit" disabled={busy !== null}>
                  {busy === 'password' ? t('auth.passwordBusy') : t('auth.passwordLogin')}
                </button>
                <button className="wp-auth__alt" type="button" onClick={() => showMode('signup')}>
                  {t('auth.signupLink')}
                </button>
                <button className="wp-auth__alt wp-auth__alt--back" type="button" onClick={() => showMode('choices')}>
                  {t('auth.backToLoginOptions')}
                </button>
              </form>
            )}

            {authMode === 'signup' && (
              <form className="wp-auth__form wp-landing-sheet__form" onSubmit={handleSignup}>
                {field(
                  'landing-signup-name',
                  t('auth.displayName'),
                  displayName,
                  setDisplayName,
                  'text',
                  'name',
                )}
                {field('landing-signup-email', t('auth.email'), email, setEmail, 'email', 'username')}
                {field(
                  'landing-signup-password',
                  t('auth.password'),
                  password,
                  setPassword,
                  'password',
                  'new-password',
                )}
                {field(
                  'landing-signup-code',
                  t('auth.invitationCode'),
                  invitationCode,
                  setInvitationCode,
                )}
                {error && <p className="wp-auth__error">{error}</p>}
                <button className="wp-auth__submit" type="submit" disabled={busy !== null}>
                  {busy === 'signup' ? t('auth.signupBusy') : t('auth.signupSubmit')}
                </button>
                <button className="wp-auth__alt" type="button" onClick={() => showMode('password')}>
                  {t('auth.loginLink')}
                </button>
                <button className="wp-auth__alt wp-auth__alt--back" type="button" onClick={() => showMode('choices')}>
                  {t('auth.backToLoginOptions')}
                </button>
              </form>
            )}

            {error && authMode === 'choices' ? <p className="wp-auth__error">{error}</p> : null}
          </section>
        </div>
      )}
    </main>
  );
}
