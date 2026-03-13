import { X, CaretRight, SignOut, XCircle } from '@phosphor-icons/react';
import { useNavigate } from 'react-router-dom';
import { clearLocalSession } from '@/lib/localAuth';
import './Profile.css';

export default function Profile() {
  const navigate = useNavigate();

  return (
    <main className="profile-page">
      <header className="header-section">
        <button className="icon-btn" onClick={() => navigate('/trips')}><X size={20} /></button>
      </header>

      <section className="profile-hero">
        <div className="avatar-container"><div className="avatar-glow" /><div className="profile-avatar" /></div>
        <h1 className="profile-name">Elena Rostova</h1>
        <div className="profile-email">elena.rostova@example.com</div>

        <div className="stats-grid">
          <div className="stat-item"><div className="stat-value">24</div><div className="stat-label">Cities</div></div>
          <div className="stat-item"><div className="stat-value">12</div><div className="stat-label">Countries</div></div>
          <div className="stat-item"><div className="stat-value">8</div><div className="stat-label">Journeys</div></div>
        </div>
      </section>

      <section className="settings-section">
        <div className="section-title">Personal Information</div>
        <div className="settings-card">
          <div className="setting-item"><div className="setting-label">Display Name</div><div className="setting-value">Elena Rostova <CaretRight size={16} /></div></div>
          <div className="setting-item"><div className="setting-label">Email Address</div><div className="setting-value">elena.r***@example.com <CaretRight size={16} /></div></div>
          <div className="setting-item"><div className="setting-label">Password</div><div className="setting-value">•••••••• <CaretRight size={16} /></div></div>
        </div>

        <div className="section-title">Preferences</div>
        <div className="settings-card">
          <div className="setting-item"><div className="setting-label">Currency</div><div className="setting-value">USD ($) <CaretRight size={16} /></div></div>
          <div className="setting-item"><div className="setting-label">Language</div><div className="setting-value">English <CaretRight size={16} /></div></div>
        </div>

        <div className="section-title danger-title">Danger Zone</div>
        <div className="danger-zone">
          <div className="danger-item" onClick={() => { clearLocalSession(); navigate('/login'); }}><div>Sign Out</div><SignOut size={18} /></div>
          <div className="danger-item"><div><div>Deactivate Account</div><div className="danger-desc">Temporarily hide your profile and journeys.</div></div><XCircle size={18} /></div>
        </div>
      </section>
    </main>
  );
}
