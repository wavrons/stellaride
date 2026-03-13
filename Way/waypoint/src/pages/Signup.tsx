import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from '@phosphor-icons/react';
import './Auth.css';

export default function Signup() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [invitationCode, setInvitationCode] = useState('');
  const [isLeaving, setIsLeaving] = useState(false);

  const navigateWithFade = (path: string) => {
    setIsLeaving(true);
    window.setTimeout(() => navigate(path), 180);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: Implement Supabase signup with invitation code validation
    console.log('Signup:', { email, password, displayName, invitationCode });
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
          <h1 className="auth-title">Create account</h1>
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

            <button type="submit" className="auth-submit">
              Create Account
            </button>
          </form>

          <p className="auth-footnote">
            Already have an account?{' '}
            <button type="button" className="auth-link" onClick={() => navigateWithFade('/login')}>
              Sign in
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
