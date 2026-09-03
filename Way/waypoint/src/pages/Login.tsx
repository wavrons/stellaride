import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/hooks';
import { signInWithPasskey } from '@/lib/passkey';
import { useRouteTransition } from '@/components/waypoint';
import './Auth.css';

type LoginMode = 'password' | null;
type BusyState = 'passkey' | 'password' | null;

/**
 * Temporary login UI. The previous screen authenticated against lib/localAuth (two
 * hardcoded dev accounts in localStorage) while ProtectedRoute checks the Supabase
 * session, so logging in bounced straight back here. This uses Supabase directly.
 */
export default function Login() {
  const navigate = useNavigate();
  const { navigateWithTransition } = useRouteTransition();
  const [searchParams] = useSearchParams();
  const { t } = useTranslation();
  const { signIn, user } = useAuth();
  const initialPasswordMode = searchParams.get('method') === 'password';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<BusyState>(null);
  const [choicesOpen, setChoicesOpen] = useState(initialPasswordMode);
  const [mode, setMode] = useState<LoginMode>(initialPasswordMode ? 'password' : null);

  // Already signed in — skip the form.
  useEffect(() => {
    if (user) navigateWithTransition('/day', { replace: true });
  }, [user, navigateWithTransition]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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

  const showChoices = () => {
    setChoicesOpen(true);
    setError('');
  };

  const showPasswordLogin = () => {
    setMode('password');
    setError('');
  };

  const handlePasskeyLogin = async () => {
    setMode(null);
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

  return (
    <main className="wp-auth">
      <h1 className="wp-auth__brand">
        Waypoint<span>.</span>
      </h1>
      <p className="wp-auth__quote">
        {t('auth.quote')}
      </p>

      <button
        className="wp-auth__cta wp-auth__cta--primary"
        type="button"
        onClick={showChoices}
        aria-expanded={choicesOpen}
        aria-controls="wp-login-options"
        disabled={busy !== null}
      >
        {t('auth.bonVoyage')}
      </button>

      {choicesOpen && (
        <section className="wp-auth__choices" id="wp-login-options" aria-label="Login options">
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
            onClick={showPasswordLogin}
            disabled={busy !== null}
          >
            {t('auth.passwordLogin')}
          </button>
        </section>
      )}

      {error && mode !== 'password' && <p className="wp-auth__error">{error}</p>}

      {mode === 'password' && (
        <form className="wp-auth__form" onSubmit={handleSubmit}>
          <div className="wp-auth__field">
            <label className="wp-auth__label" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              className="wp-auth__input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              inputMode="email"
              disabled={busy !== null}
              required
            />
          </div>

          <div className="wp-auth__field">
            <label className="wp-auth__label" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              className="wp-auth__input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              /* Lets the OS offer a saved password or passkey. */
              autoComplete="current-password webauthn"
              disabled={busy !== null}
              required
            />
          </div>

          {error && <p className="wp-auth__error">{error}</p>}

          <button className="wp-auth__submit" type="submit" disabled={busy !== null}>
            {busy === 'password' ? t('auth.passwordBusy') : t('auth.passwordLogin')}
          </button>
        </form>
      )}

      <button className="wp-auth__alt" onClick={() => navigate('/signup')}>
        {t('auth.signupLink')}
      </button>
    </main>
  );
}
