import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft } from '@phosphor-icons/react';
import { useAuth } from '@/hooks';
import './Auth.css';

type AuthNavState = {
  flipFrom?: 'login' | 'signup';
} | null;

export default function Signup() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signUp } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [invitationCode, setInvitationCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [isReturningToLanding, setIsReturningToLanding] = useState(false);
  const [panelAnimClass, setPanelAnimClass] = useState('');
  const [pendingFlipTarget, setPendingFlipTarget] = useState<'login' | null>(null);
  const flipFallbackTimerRef = useRef<number | null>(null);

  const clearFlipFallbackTimer = () => {
    if (flipFallbackTimerRef.current === null) {
      return;
    }
    window.clearTimeout(flipFallbackTimerRef.current);
    flipFallbackTimerRef.current = null;
  };

  const navigateToLoginWithFlip = () => {
    clearFlipFallbackTimer();
    navigate('/login', { state: { flipFrom: 'signup' } });
  };

  const navigateBackToLanding = () => {
    setIsReturningToLanding(true);
    window.setTimeout(() => navigate('/', { state: { fromAuthBack: true } }), 460);
  };

  const flipToLogin = () => {
    if (loading || panelAnimClass.startsWith('flip-out') || pendingFlipTarget) {
      return;
    }

    setPendingFlipTarget('login');
    setPanelAnimClass('flip-out-right');
    flipFallbackTimerRef.current = window.setTimeout(() => {
      navigateToLoginWithFlip();
    }, 420);
  };

  useEffect(() => {
    const navState = location.state as AuthNavState;
    if (navState?.flipFrom !== 'login') {
      return;
    }

    setPanelAnimClass('flip-in-from-right');
    navigate(location.pathname, { replace: true, state: null });
  }, [location.pathname, location.state, navigate]);

  useEffect(() => {
    return () => {
      clearFlipFallbackTimer();
    };
  }, []);

  const handlePanelAnimationEnd = (e: React.AnimationEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) {
      return;
    }

    if (panelAnimClass === 'flip-out-right' && pendingFlipTarget === 'login') {
      setPendingFlipTarget(null);
      navigateToLoginWithFlip();
      return;
    }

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
      await signUp(email, password, displayName, invitationCode);
      navigate('/trips');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create account');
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
            <h1 className="auth-title">Create account</h1>
          </div>
          <p className="auth-subtitle">Join Waypoint with an invitation code</p>

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="auth-field">
              <label className="auth-label">Display Name</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
                className="auth-input"
              />
            </div>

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

            <div className="auth-field">
              <label className="auth-label">Invitation Code</label>
              <input
                type="text"
                value={invitationCode}
                onChange={(e) => setInvitationCode(e.target.value)}
                required
                placeholder="Enter your invitation code"
                className="auth-input"
              />
            </div>

            <button type="submit" className="auth-submit" disabled={loading}>
              {loading ? 'Creating account...' : 'Create Account'}
            </button>

            {error && <p className="auth-error">{error}</p>}
          </form>

          <p className="auth-footnote">
            Already have an account?{' '}
            <button type="button" className="auth-link" onClick={flipToLogin}>
              Sign in
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
