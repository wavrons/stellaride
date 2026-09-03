import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/hooks';
import { signInWithPasskey } from '@/lib/passkey';
import { acquireMotionLock } from '@/components/overlay/motionTransaction';
import { useRouteTransition } from '@/components/waypoint';
import './Auth.css';

type AuthMode = 'choices' | 'password' | 'signup';
type BusyState = 'passkey' | 'password' | 'signup' | null;
type SheetPhase = 'closed' | 'entering' | 'open' | 'exiting';
type ModePhase = 'idle' | 'exiting' | 'resizing' | 'entering';

/** Temporary landing. Sends an existing session straight to Day. */
export default function Landing() {
  const { navigateWithTransition } = useRouteTransition();
  const { t } = useTranslation();
  const { user, loading, signIn, signUp } = useAuth();
  const reduceMotion = useReducedMotion();
  const releaseRef = useRef<(() => void) | null>(null);
  const [sheetMounted, setSheetMounted] = useState(false);
  const [sheetPresented, setSheetPresented] = useState(false);
  const [sheetPhase, setSheetPhase] = useState<SheetPhase>('closed');
  const [authMode, setAuthMode] = useState<AuthMode>('choices');
  const [nextMode, setNextMode] = useState<AuthMode | null>(null);
  const [modePhase, setModePhase] = useState<ModePhase>('idle');
  const [busy, setBusy] = useState<BusyState>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [invitationCode, setInvitationCode] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loading && user) navigateWithTransition('/day', { replace: true });
  }, [user, loading, navigateWithTransition]);

  useEffect(
    () => () => {
      releaseRef.current?.();
      releaseRef.current = null;
    },
    [],
  );

  const releaseMotion = () => {
    releaseRef.current?.();
    releaseRef.current = null;
  };

  const requestMode = (mode: AuthMode) => {
    if (mode === authMode || sheetPhase !== 'open' || modePhase !== 'idle' || busy) return;
    const release = acquireMotionLock();
    if (!release) return;
    releaseRef.current = release;
    setNextMode(mode);
    setError('');
    setModePhase('exiting');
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
    if (sheetPhase !== 'closed') return;
    const release = acquireMotionLock();
    if (!release) return;
    releaseRef.current = release;
    setAuthMode('choices');
    setNextMode(null);
    setModePhase('idle');
    setError('');
    setSheetMounted(true);
    setSheetPresented(true);
    setSheetPhase('entering');
  };

  const closeChoices = () => {
    if (busy || sheetPhase !== 'open' || modePhase !== 'idle') return;
    const release = acquireMotionLock();
    if (!release) return;
    releaseRef.current = release;
    setSheetPresented(false);
    setSheetPhase('exiting');
  };

  const handleSheetAnimationComplete = () => {
    if (sheetPhase === 'entering') {
      setSheetPhase('open');
      releaseMotion();
      return;
    }
    if (sheetPhase === 'exiting') {
      setSheetMounted(false);
      setSheetPhase('closed');
      releaseMotion();
    }
  };

  const handleContentAnimationComplete = () => {
    if (modePhase === 'exiting' && nextMode) {
      setAuthMode(nextMode);
      setNextMode(null);
      setModePhase('resizing');
      return;
    }
    if (modePhase === 'entering') {
      setModePhase('idle');
      releaseMotion();
    }
  };

  const handleLayoutAnimationComplete = () => {
    if (modePhase === 'resizing') setModePhase('entering');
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
        disabled={busy !== null || modePhase !== 'idle'}
        required
      />
    </div>
  );

  const sheetTransition = reduceMotion
    ? { duration: 0.001 }
    : { type: 'spring' as const, stiffness: 420, damping: 38, mass: 0.9 };
  const contentTransition = reduceMotion ? { duration: 0.001 } : { duration: 0.18, ease: 'easeOut' as const };
  const contentVisible = modePhase === 'idle' || modePhase === 'entering';
  const controlsDisabled = busy !== null || modePhase !== 'idle' || sheetPhase !== 'open';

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
          className="wp-auth__cta wp-auth__cta--primary wp-landing__cta"
          type="button"
          onClick={openChoices}
          aria-expanded={sheetPresented}
          aria-controls="wp-landing-options"
          disabled={sheetPhase !== 'closed'}
        >
          {t('auth.bonVoyage')}
        </button>
      </div>

      {sheetMounted && (
        <div className="wp-landing-sheet" role="dialog" aria-modal="true" aria-label="Login options">
          <button
            className="wp-landing-sheet__backdrop"
            type="button"
            aria-label="Close login options"
            onClick={closeChoices}
          />
          <motion.section
            className="wp-landing-sheet__panel"
            id="wp-landing-options"
            initial={{ y: '100%' }}
            animate={{ y: sheetPresented ? '0%' : '100%' }}
            transition={sheetTransition}
            layout="size"
            onAnimationComplete={handleSheetAnimationComplete}
            onLayoutAnimationComplete={handleLayoutAnimationComplete}
          >
            <div className="wp-landing-sheet__grabber" aria-hidden="true" />
            <motion.div
              className="wp-landing-sheet__content"
              animate={{ opacity: contentVisible ? 1 : 0, y: contentVisible ? 0 : 8 }}
              transition={contentTransition}
              onAnimationComplete={handleContentAnimationComplete}
              aria-busy={modePhase !== 'idle'}
            >
              {authMode === 'choices' && (
                <>
                  <div className="wp-auth__choices">
                    <button
                      className="wp-auth__choice"
                      type="button"
                      onClick={handlePasskeyLogin}
                      disabled={controlsDisabled}
                    >
                      {busy === 'passkey' ? t('auth.passkeyBusy') : t('auth.passkeyLogin')}
                    </button>
                    <button
                      className="wp-auth__choice"
                      type="button"
                      onClick={() => requestMode('password')}
                      disabled={controlsDisabled}
                    >
                      {t('auth.passwordLogin')}
                    </button>
                  </div>
                  <button
                    className="wp-auth__alt"
                    type="button"
                    onClick={() => requestMode('signup')}
                    disabled={controlsDisabled}
                  >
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
                  <button className="wp-auth__submit" type="submit" disabled={controlsDisabled}>
                    {busy === 'password' ? t('auth.passwordBusy') : t('auth.passwordLogin')}
                  </button>
                  <button
                    className="wp-auth__alt"
                    type="button"
                    onClick={() => requestMode('signup')}
                    disabled={controlsDisabled}
                  >
                    {t('auth.signupLink')}
                  </button>
                  <button
                    className="wp-auth__alt wp-auth__alt--back"
                    type="button"
                    onClick={() => requestMode('choices')}
                    disabled={controlsDisabled}
                  >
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
                  <button className="wp-auth__submit" type="submit" disabled={controlsDisabled}>
                    {busy === 'signup' ? t('auth.signupBusy') : t('auth.signupSubmit')}
                  </button>
                  <button
                    className="wp-auth__alt"
                    type="button"
                    onClick={() => requestMode('password')}
                    disabled={controlsDisabled}
                  >
                    {t('auth.loginLink')}
                  </button>
                  <button
                    className="wp-auth__alt wp-auth__alt--back"
                    type="button"
                    onClick={() => requestMode('choices')}
                    disabled={controlsDisabled}
                  >
                    {t('auth.backToLoginOptions')}
                  </button>
                </form>
              )}

              {error && authMode === 'choices' ? <p className="wp-auth__error">{error}</p> : null}
            </motion.div>
          </motion.section>
        </div>
      )}
    </main>
  );
}
