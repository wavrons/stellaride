import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight } from '@phosphor-icons/react';
import './Landing.css';

type LandingNavState = {
  fromAuthBack?: boolean;
} | null;

export default function Landing() {
  const navigate = useNavigate();
  const location = useLocation();
  const [isLeaving, setIsLeaving] = useState(false);
  const [isMorphingToAuth, setIsMorphingToAuth] = useState(false);
  const [isReturningFromAuth, setIsReturningFromAuth] = useState(false);

  const navigateWithFade = (path: string) => {
    setIsLeaving(true);
    window.setTimeout(() => navigate(path), 180);
  };

  const startAuthMorph = () => {
    if (isMorphingToAuth) {
      return;
    }
    setIsMorphingToAuth(true);
    window.setTimeout(() => navigate('/login'), 460);
  };

  useEffect(() => {
    const navState = location.state as LandingNavState;
    if (!navState?.fromAuthBack) {
      return;
    }

    setIsReturningFromAuth(true);
    const timer = window.setTimeout(() => setIsReturningFromAuth(false), 580);
    navigate(location.pathname, { replace: true, state: null });

    return () => window.clearTimeout(timer);
  }, [location.pathname, location.state, navigate]);
  
  // Detect user language (simple detection, can be enhanced with i18next)
  const userLang = navigator.language.toLowerCase();
  const isChinese = userLang.includes('zh');

  const quote = isChinese 
    ? {
        text: (
          <>
            <span className="quote-line">唐僧之所以成為唐僧，</span>
            <br />
            <span className="quote-line">不是經書，</span>
            <br />
            <span className="quote-line">是那條取經的路。</span>
          </>
        ),
        author: '— 詹青雲'
      }
    : {
        text: (
          <>
            The world is a book,
            <br />
            and those who do not travel read only a page.
          </>
        ),
        author: '— Saint Augustine'
      };

  return (
    <div
      className={`landing-page ${isLeaving ? 'leaving' : ''} ${
        isMorphingToAuth ? 'to-auth' : ''
      } ${isReturningFromAuth ? 'from-auth' : ''}`}
    >
      <div className="background-overlay" />

      <header className="nav-header">
        <div className="logo">WAYPOINT</div>
        <div 
          className="user-profile"
          onClick={() => navigateWithFade('/login')}
          style={{ cursor: 'pointer' }}
        />
      </header>

      <div className="content-wrapper">
        <div className="quote-container">
          <h1 className="quote-text" lang={isChinese ? 'zh' : 'en'}>
            {quote.text}
          </h1>
          <p className="quote-author">{quote.author}</p>
        </div>

        <div className="cta-container">
          <button 
            className="btn-start"
            onClick={startAuthMorph}
            disabled={isMorphingToAuth}
          >
            <span className="btn-start-label">Start Exploring</span>
            <ArrowRight className="btn-start-icon" size={24} weight="bold" />
          </button>
        </div>
      </div>

      <div className="scroll-hint">
        <div className="dot-line" />
      </div>

      <footer className="footer-info">
        WAYPOINT @2026 All Rights Reserved.
      </footer>
    </div>
  );
}
