import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/hooks';
import { useRouteTransition } from '@/components/waypoint';
import './Auth.css';

/**
 * Temporary signup UI. The previous screen console.logged the form and created nothing.
 * This calls the real Supabase signUp, which validates an invitation code first.
 *
 * Known limitation: useAuth.signUp reads the unprefixed `invitation_codes` table, which
 * no longer exists after the way_ rename, so validation will fail until that query is
 * updated. Not on the critical path for this trip — both travellers already have
 * accounts — but this page will not succeed as-is.
 */
export default function Signup() {
  const navigate = useNavigate();
  const { navigateWithTransition } = useRouteTransition();
  const { t } = useTranslation();
  const { signUp } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [invitationCode, setInvitationCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await signUp(email.trim(), password, displayName.trim(), invitationCode.trim());
      navigateWithTransition('/day', { replace: true });
    } catch (err) {
      setError((err as Error).message || t('auth.signupFailed'));
    } finally {
      setBusy(false);
    }
  };

  const field = (
    id: string,
    label: string,
    value: string,
    onChange: (v: string) => void,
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
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        required
      />
    </div>
  );

  return (
    <main className="wp-auth">
      <h1 className="wp-auth__brand">
        Waypoint<span>.</span>
      </h1>
      <p className="wp-auth__tagline">{t('auth.signupTagline')}</p>

      <form className="wp-auth__form" onSubmit={handleSubmit}>
        {field('name', t('auth.displayName'), displayName, setDisplayName, 'text', 'name')}
        {field('email', t('auth.email'), email, setEmail, 'email', 'username')}
        {field('password', t('auth.password'), password, setPassword, 'password', 'new-password')}
        {field('code', t('auth.invitationCode'), invitationCode, setInvitationCode)}

        {error && <p className="wp-auth__error">{error}</p>}

        <button className="wp-auth__submit" type="submit" disabled={busy}>
          {busy ? t('auth.signupBusy') : t('auth.signupSubmit')}
        </button>
      </form>

      <button className="wp-auth__alt" onClick={() => navigate('/login')}>
        {t('auth.loginLink')}
      </button>
    </main>
  );
}
