import { useNavigate } from 'react-router-dom';
import { useAuth, useTrips } from '@/hooks';
import { TripsSkeleton } from '@/components/ui';
import {
  buildTripBackgroundImage,
  getDisplayInitials,
} from '@/lib/visuals';
import plusCircleSvg from '@/icons/plus-circle-light.svg';
import './Trips.css';

export default function Trips() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { trips: dbTrips, loading } = useTrips();

  const fallbackName =
    String(user?.user_metadata?.display_name || user?.user_metadata?.full_name || '') ||
    (user?.email ? user.email.split('@')[0] : 'Traveler');
  const profileAvatarUrl = String(user?.user_metadata?.avatar_url || '');
  const profileInitials = getDisplayInitials(fallbackName);

  const displayTrips = dbTrips.map((trip, index) => ({
    id: trip.id,
    title: trip.title,
    volNumber: String(index + 1).padStart(3, '0'),
    coverImage: trip.cover_image_url,
  }));

  if (loading) {
    return (
      <main className="trips-page">
        <div className="trips-bg" style={{ backgroundImage: buildTripBackgroundImage() }} />
        <div className="trips-gradient" />
        <div className="trips-content"><TripsSkeleton /></div>
      </main>
    );
  }

  return (
    <main className="trips-page">
      {/* Background image layer */}
      <div
        className="trips-bg"
        style={{
          backgroundImage: buildTripBackgroundImage(),
        }}
      />
      {/* Dark gradient overlay at top */}
      <div className="trips-gradient" />

      {/* Content */}
      <div className="trips-content">
        {/* Header: MY TRIPS + Avatar */}
        <header className="trips-header">
          <h1 className="trips-title">MY TRIPS</h1>
          <div
            className={`trips-avatar${profileAvatarUrl ? ' has-image' : ''}`}
            onClick={() => navigate('/profile')}
            role="button"
            aria-label="Profile"
            style={profileAvatarUrl ? { backgroundImage: `url('${profileAvatarUrl}')` } : undefined}
          >
            {!profileAvatarUrl && <span className="trips-avatar-initials">{profileInitials}</span>}
          </div>
        </header>

        {/* Card grid */}
        <div className="trips-grid">
          {/* New Trip card */}
          <article
            className="trip-card trip-card-new"
            onClick={() => navigate('/trips/new')}
          >
            <img src={plusCircleSvg} alt="" className="trip-card-new-icon" />
            <span className="trip-card-new-label">New Trip</span>
          </article>

          {/* Trip cards */}
          {displayTrips.map((trip) => (
            <article
              key={trip.id}
              className="trip-card"
              onClick={() => navigate(`/trips/${trip.id}`)}
            >
              <span className="trip-card-vol">VOL. {trip.volNumber}</span>
              <h2 className="trip-card-title">{trip.title}</h2>
            </article>
          ))}
        </div>
      </div>

      {/* Bottom scroll edge effect */}
      <div className="trips-scroll-edge" />
    </main>
  );
}
