import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from '@phosphor-icons/react';
import { authenticateLocal, saveLocalSession } from '@/lib/localAuth';
import './Auth.css';

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLeaving, setIsLeaving] = useState(false);

  const navigateWithFade = (path: string) => {
    setIsLeaving(true);
    window.setTimeout(() => navigate(path), 180);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const session = authenticateLocal(email, password);
    if (!session) {
      setError('Invalid email or password. Please check your localhost test credentials.');
      return;
    }

    saveLocalSession(session);
    setError('');
    navigate('/trips');
  };

  return (
    <div className={`auth-page ${isLeaving ? 'leaving' : ''}`}>
      <div className="auth-background-overlay" />

      <div className="auth-content">
        <button className="auth-back" onClick={() => navigateWithFade('/')}>
          <ArrowLeft size={20} />
          Back
        </button>

        <div className="auth-panel">
          <h1 className="auth-title">Welcome back</h1>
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

            <button type="submit" className="auth-submit">
              Sign In
            </button>

            {error && <p className="auth-error">{error}</p>}
          </form>

          <p className="auth-footnote">
            New here?{' '}
            <button type="button" className="auth-link" onClick={() => navigateWithFade('/signup')}>
              Create account
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
