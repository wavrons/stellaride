import { useState } from 'react';
import { ArrowLeft, SignOut, XCircle, CaretRight, X, ArrowUpRight } from '@phosphor-icons/react';
import { useNavigate } from 'react-router-dom';
import { clearLocalSession } from '@/lib/localAuth';
import { IconButton, Footer } from '@/components/ui';
import './Profile.css';

type CardType = 'profile' | 'admin' | 'language' | 'danger' | null;

type WatermarkPosition = {
  x: number;
  y: number;
  rotation: number;
};

type WatermarkPositions = {
  english: WatermarkPosition;
  japanese: WatermarkPosition;
  chinese: WatermarkPosition;
};

const WATERMARK_POSITIONS: WatermarkPositions = {
  english: { x: -20, y: 5, rotation: -12 },
  japanese: { x: 83, y: 6, rotation: -30 },
  chinese: { x: 104, y: 8, rotation: -30 },
};

export default function Profile() {
  const navigate = useNavigate();
  const [selectedCard, setSelectedCard] = useState<CardType>('profile');
  const [showPanel, setShowPanel] = useState(true);
  
  // TODO: Get actual user role from auth context
  const userRole = 'admin'; // Mock for now

  const handleCardClick = (cardType: CardType) => {
    if (cardType === 'admin') {
      navigate('/admin/dashboard');
      return;
    }
    setSelectedCard(cardType);
    setShowPanel(true);
  };

  const handleClosePanel = () => {
    // Don't allow closing if profile is selected
    if (selectedCard === 'profile') return;
    setShowPanel(false);
    setSelectedCard(null);
  };

  const profileCards = [
    { 
      type: 'profile' as CardType,
      label: 'USER PROFILE', 
      value: 'Elena Rostova', 
      subtitle: 'elena.rostova@example.com',
      bgImage: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&h=400&fit=crop',
    },
    ...(userRole === 'admin' ? [{ 
      type: 'admin' as CardType,
      label: 'ADMIN DASHBOARD', 
      value: 'Manage', 
      subtitle: 'Users & Settings',
      bgImage: '/waypoint/admin-users-bg.jpg',
    }] : []),
    { 
      type: 'language' as CardType,
      label: 'LANGUAGE', 
      value: 'English', 
      subtitle: 'Change Language',
      bgImage: '/waypoint/admin-invitations-bg.jpg',
    },
    { 
      type: 'danger' as CardType,
      label: 'DANGER ZONE', 
      value: 'Danger Zone', 
      subtitle: 'Account Settings',
      bgImage: '/waypoint/admin-admins-bg.jpg',
      isDanger: true,
    },
  ];

  const getPanelTitle = () => {
    switch (selectedCard) {
      case 'profile': return 'Personal Information';
      case 'language': return 'Language';
      case 'danger': return 'Danger Zone';
      default: return 'Profile';
    }
  };

  const heroStyle = {
    backgroundImage: `linear-gradient(to bottom, rgba(0, 0, 0, 0.3) 0%, rgba(0, 0, 0, 0.7) 60%, rgba(0, 0, 0, 0.9) 100%), url(/waypoint/profile-bg.png)`,
    backgroundSize: 'cover',
    backgroundPosition: '50% 50%',
  } as React.CSSProperties;

  return (
    <main className="profile-page">
      <section className="profile-hero" style={heroStyle}>
        <nav className="profile-nav">
          <IconButton variant="ghost" onClick={() => navigate('/trips')} ariaLabel="Go back">
            <ArrowLeft size={20} />
          </IconButton>
          <h1 className="profile-title">Profile</h1>
          <div style={{ width: '40px' }} />
        </nav>

        <div className="cards-container">
          <div className="horizontal-scroll">
            {profileCards.map((card) => (
              <article
                key={card.type}
                className={`profile-card ${card.isDanger ? 'danger-card' : ''}`}
                onClick={() => handleCardClick(card.type)}
                style={{
                  backgroundImage: `linear-gradient(to bottom, rgba(0, 0, 0, 0.3) 0%, rgba(0, 0, 0, 0.7) 60%, rgba(0, 0, 0, 0.9) 100%), url(${card.bgImage})`,
                  backgroundSize: 'cover',
                  backgroundPosition: '50% 50%',
                }}
              >
                {card.type === 'admin' && (
                  <ArrowUpRight size={24} weight="bold" className="card-route-arrow" />
                )}
                <div className="card-value">{card.value}</div>
                <div className="card-subtitle">{card.subtitle}</div>
              </article>
            ))}
          </div>
        </div>

        <section className={`info-panel ${showPanel ? 'open' : ''}`}>
          <div className="panel-handle" />
          {selectedCard && (
            <button className="panel-close" onClick={handleClosePanel} aria-label="Close">
              <X size={20} weight="bold" />
            </button>
          )}
          <h2 className="panel-title">{getPanelTitle()}</h2>
          <div className="panel-content">
            {selectedCard === 'profile' ? (
              <div className="panel-content-detail">
                <div className="detail-group">
                  <div className="detail-label">Display Name</div>
                  <div className="detail-value setting-row" onClick={() => console.log('Edit display name')}>Elena Rostova <CaretRight size={16} className="caret-icon" /></div>
                </div>
                <div className="detail-group">
                  <div className="detail-label">Email Address</div>
                  <div className="detail-value setting-row" onClick={() => console.log('Edit email')}>elena.r***@example.com <CaretRight size={16} className="caret-icon" /></div>
                </div>
                <div className="detail-group">
                  <div className="detail-label">Password</div>
                  <div className="detail-value setting-row" onClick={() => console.log('Edit password')}>•••••••• <CaretRight size={16} className="caret-icon" /></div>
                </div>
              </div>
            ) : selectedCard === 'language' ? (
              <div className="panel-content-detail">
                <div className="language-options-vertical">
                  <button className="language-option active">
                    English
                    <span
                      className="watermark-draggable watermark-hover-only"
                      style={{
                        position: 'absolute',
                        left: `${WATERMARK_POSITIONS.english.x}px`,
                        top: `${WATERMARK_POSITIONS.english.y}px`,
                        transform: `rotate(${WATERMARK_POSITIONS.english.rotation}deg)`,
                      }}
                    >
                      Good <br /> Morning
                    </span>
                  </button>
                  <div className="language-options-bottom">
                    <button className="language-option">
                      日本語
                      <div className="watermark-overlay">
                        <span
                          className="watermark-draggable watermark-vertical watermark-hover-only"
                          style={{
                            position: 'absolute',
                            left: `${WATERMARK_POSITIONS.japanese.x}px`,
                            top: `${WATERMARK_POSITIONS.japanese.y}px`,
                            transform: `rotate(${WATERMARK_POSITIONS.japanese.rotation}deg)`,
                          }}
                        >
                          おはよう
                        </span>
                      </div>
                    </button>
                    <button className="language-option">
                      中文繁體
                      <div className="watermark-overlay">
                        <span
                          className="watermark-draggable watermark-vertical watermark-hover-only"
                          style={{
                            position: 'absolute',
                            left: `${WATERMARK_POSITIONS.chinese.x}px`,
                            top: `${WATERMARK_POSITIONS.chinese.y}px`,
                            transform: `rotate(${WATERMARK_POSITIONS.chinese.rotation}deg)`,
                          }}
                        >
                          早安
                        </span>
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            ) : selectedCard === 'danger' ? (
              <div className="panel-content-detail">
                <button className="danger-action" onClick={() => { clearLocalSession(); navigate('/login'); }}>
                  <SignOut size={18} weight="bold" />
                  Sign Out
                </button>
                <button className="danger-action">
                  <XCircle size={18} weight="bold" />
                  <div>
                    <div>Deactivate Account</div>
                    <div className="danger-desc">Temporarily hide your profile and journeys.</div>
                  </div>
                </button>
              </div>
            ) : (
              <div className="panel-placeholder">
                Select a card
              </div>
            )}
          </div>
        </section>
      </section>

      <Footer />
    </main>
  );
}
