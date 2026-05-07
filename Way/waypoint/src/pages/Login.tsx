import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft } from '@phosphor-icons/react';
import { useAuth } from '@/hooks';
import './Auth.css';

type AuthNavState = {
  flipFrom?: 'login' | 'signup';
} | null;

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [isReturningToLanding, setIsReturningToLanding] = useState(false);
  const [panelAnimClass, setPanelAnimClass] = useState('');

  const navigateBackToLanding = () => {
    setIsReturningToLanding(true);
    window.setTimeout(() => navigate('/', { state: { fromAuthBack: true } }), 460);
  };

  const flipToSignup = () => {
    if (loading || panelAnimClass.startsWith('flip-out')) {
      return;
    }
    setPanelAnimClass('flip-out-left');
    window.setTimeout(() => navigate('/signup', { state: { flipFrom: 'login' } }), 420);
  };

  useEffect(() => {
    const navState = location.state as AuthNavState;
    if (navState?.flipFrom !== 'signup') {
      return;
    }

    setPanelAnimClass('flip-in-from-left');
    navigate(location.pathname, { replace: true, state: null });
  }, [location.pathname, location.state, navigate]);

  const handlePanelAnimationEnd = () => {
    if (!panelAnimClass.startsWith('flip-in')) {
      return;
    }
    setPanelAnimClass('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await signIn(email, password);
      navigate('/trips');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to sign in');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`auth-page ${
        isReturningToLanding ? 'returning-to-landing' : ''
      }`}
    >
      <div className="auth-background-overlay" />

      <div className="auth-content">
        <div
          className={`auth-panel ${panelAnimClass}`}
          onAnimationEnd={handlePanelAnimationEnd}
        >
          <div className="auth-panel-header">
            <button
              className="auth-back-inline"
              onClick={navigateBackToLanding}
              type="button"
              aria-label="Back to landing"
            >
              <ArrowLeft size={18} />
            </button>
            <h1 className="auth-title">Welcome back</h1>
          </div>
          <p className="auth-subtitle">Sign in to continue your journey</p>

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="auth-field">
              <label className="auth-label">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="auth-input"
              />
            </div>

            <div className="auth-field">
              <label className="auth-label">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="auth-input"
              />
            </div>

            <button type="submit" className="auth-submit" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In'}
            </button>

            {error && <p className="auth-error">{error}</p>}
          </form>

          <p className="auth-footnote">
            New here?{' '}
            <button type="button" className="auth-link" onClick={flipToSignup}>
              Create account
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
