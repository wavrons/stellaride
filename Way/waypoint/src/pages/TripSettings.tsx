import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Copy, ArrowsClockwise, UserPlus, Trash } from '@phosphor-icons/react';
import { getTripById } from '@/data/sampleTrips';
import { buildAccountBackgroundImage } from '@/lib/visuals';
import { IconButton, Button, Input, Badge, Avatar } from '@/components/ui';
import './TripSettings.css';

export default function TripSettings() {
  const navigate = useNavigate();
  const { tripId = '' } = useParams();
  const trip = getTripById(tripId);
  const [visitorPin, setVisitorPin] = useState('1234');
  const [shareEmail, setShareEmail] = useState('');
  const [sharedUsers] = useState([
    { id: '1', name: 'Alice Chen', email: 'alice@example.com', travelerName: 'Alice' },
    { id: '2', name: 'Bob Smith', email: 'bob@example.com', travelerName: 'Bob' },
  ]);

  const handleCopyPin = () => {
    navigator.clipboard.writeText(visitorPin);
  };

  const handleRegeneratePin = () => {
    const newPin = Math.floor(1000 + Math.random() * 9000).toString();
    setVisitorPin(newPin);
  };

  const handleCopyVisitorLink = () => {
    const link = `${window.location.origin}/visitor/${tripId}`;
    navigator.clipboard.writeText(link);
  };

  const handleShareTrip = () => {
    console.log('Sharing trip with:', shareEmail);
    setShareEmail('');
  };

  const handleRemoveShare = (userId: string) => {
    console.log('Removing share for user:', userId);
  };

  if (!trip) {
    return (
      <main className="trip-settings-page">
        <p>Trip not found.</p>
      </main>
    );
  }

  return (
    <main className="trip-settings-page">
      <div className="settings-bg" style={{ backgroundImage: buildAccountBackgroundImage() }} />
      <div className="settings-gradient" />

      <header className="settings-header">
        <IconButton variant="ghost" onClick={() => navigate(`/trips/${tripId}`)} ariaLabel="Go back">
          <ArrowLeft size={20} />
        </IconButton>
        <h1 className="settings-title">Trip Settings</h1>
        <div style={{ width: 40 }} />
      </header>

      <div className="settings-content">
        <section className="settings-section">
          <h2 className="section-title">Visitor Access</h2>
          <p className="section-description">
            Share a PIN code for read-only access to this trip's overview and itinerary.
          </p>

          <div className="visitor-pin-card">
            <div className="pin-display">
              <span className="pin-label">PIN Code</span>
              <span className="pin-code">{visitorPin}</span>
            </div>
            <div className="pin-actions">
              <Button variant="ghost" onClick={handleCopyPin}>
                <Copy size={16} weight="bold" />
                Copy
              </Button>
              <Button variant="ghost" onClick={handleRegeneratePin}>
                <ArrowsClockwise size={16} weight="bold" />
                Regenerate
              </Button>
            </div>
          </div>

          <Button variant="secondary" onClick={handleCopyVisitorLink} fullWidth>
            <Copy size={18} weight="bold" />
            Copy Visitor Link
          </Button>
        </section>

        <section className="settings-section">
          <h2 className="section-title">Share with Users</h2>
          <p className="section-description">
            Assign travelers to registered users for full access including comments and todos.
          </p>

          <div className="share-input-group">
            <Input
              label="Email address"
              type="email"
              value={shareEmail}
              onChange={(e) => setShareEmail(e.target.value)}
              placeholder="user@example.com"
              fullWidth
            />
            <Button variant="primary" onClick={handleShareTrip} disabled={!shareEmail}>
              <UserPlus size={18} weight="bold" />
              Share
            </Button>
          </div>

          {sharedUsers.length > 0 && (
            <div className="shared-users-list">
              <h3 className="list-title">Shared with ({sharedUsers.length})</h3>
              {sharedUsers.map((user) => (
                <div key={user.id} className="shared-user-item">
                  <Avatar size="md" fallbackText={user.name} />
                  <div className="user-info">
                    <div className="user-name">{user.name}</div>
                    <div className="user-email">{user.email}</div>
                  </div>
                  <Badge variant="primary">as {user.travelerName}</Badge>
                  <IconButton
                    variant="ghost"
                    onClick={() => handleRemoveShare(user.id)}
                    ariaLabel="Remove access"
                  >
                    <Trash size={18} weight="bold" />
                  </IconButton>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="settings-section">
          <h2 className="section-title">Trip Information</h2>
          <div className="trip-info-grid">
            <div className="info-item">
              <span className="info-label">Trip ID</span>
              <span className="info-value">{trip.id}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Created</span>
              <span className="info-value">Mar 8, 2026</span>
            </div>
            <div className="info-item">
              <span className="info-label">Last Updated</span>
              <span className="info-value">Mar 13, 2026</span>
            </div>
          </div>
        </section>

        <section className="settings-section danger-zone">
          <h2 className="section-title">Danger Zone</h2>
          <Button variant="ghost" fullWidth>
            <Trash size={18} weight="bold" />
            Delete Trip
          </Button>
        </section>
      </div>
    </main>
  );
}
