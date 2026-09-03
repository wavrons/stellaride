import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, DotsThree, UsersThree, MapPin, HouseLine } from '@phosphor-icons/react';
import { getTripById } from '@/data/sampleTrips';
import { FlightCard } from '@/components/features/FlightCard';
import { Footer, IconButton } from '@/components/ui';
import cityTripImage from '../../../2_local-img/binmassam-tokyo-4807294_1920.jpg';
import springTripImage from '../../../2_local-img/deltaworks-cherry-blossoms-301253_1920.jpg';
import type { CSSProperties } from 'react';
import './TripDetail.css';

function toDisplayDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`);
  return date.toLocaleDateString('en-US', { month: 'short', day: '2-digit' }).toUpperCase();
}

export default function TripDetail() {
  const navigate = useNavigate();
  const { tripId = '' } = useParams();
  const trip = getTripById(tripId);
  const tripBackgrounds: Record<string, string> = {
    'trip-tokyo-osaka': springTripImage,
    'trip-hk-sg': cityTripImage,
  };

  const accommodationCards = [
    {
      name: 'W Osaka',
      dates: `${toDisplayDate(trip?.startDate ?? '2026-01-01')} - ${toDisplayDate(trip?.endDate ?? '2026-01-02')} • 4 Nights`,
      status: 'Check-in Tomorrow'
    }
  ];

  if (!trip) {
    return (
      <main className="trip-detail-page">
        <p>Trip not found.</p>
        <button onClick={() => navigate('/trips')} className="back-link">Back to trips</button>
      </main>
    );
  }

  const pageStyle = {
    '--trip-bg-image': `url(${tripBackgrounds[trip.id] ?? cityTripImage})`
  } as CSSProperties;

  return (
    <main className="trip-detail-page" style={pageStyle}>
      <header className="header-section">
        <div className="nav-bar">
          <IconButton variant="ghost" onClick={() => navigate('/trips')} ariaLabel="Go back to trips">
            <ArrowLeft size={20} />
          </IconButton>
          <IconButton variant="ghost" ariaLabel="More options">
            <DotsThree size={18} weight="bold" />
          </IconButton>
        </div>

        <h1 className="trip-title">{trip.title}.</h1>
        <div className="trip-dates">{toDisplayDate(trip.startDate)} — {toDisplayDate(trip.endDate)}, {trip.startDate.slice(0, 4)}</div>

        <div className="tabs-container">
          <button className="tab active">Overview</button>
          <button className="tab" onClick={() => navigate(`/daily/${trip.id}`)}>Itinerary</button>
          <button className="tab" onClick={() => navigate(`/todo?trip=${trip.id}`)}>To-Do</button>
        </div>
      </header>

      <section className="content-section">
        <div className="meta-pill-row">
          <div className="meta-pill">
            <UsersThree size={14} weight="bold" />
            <span>
              {trip.travelers.length === 1 
                ? 'You' 
                : trip.travelers.length === 2
                ? `You and ${trip.travelers[1]}`
                : `You, ${trip.travelers.slice(1, -1).join(', ')} and ${trip.travelers[trip.travelers.length - 1]}`
              }
            </span>
          </div>
          <div className="meta-pill">
            <MapPin size={14} weight="bold" />
            <span>{trip.destinations.join(', ')}</span>
          </div>
        </div>

        <div className="section-title">Upcoming Flight</div>
        <div className="swimlane">
          <div className={`swimlane-track ${trip.flights.length === 1 ? 'single-item' : ''}`}>
            {trip.flights.map((flight, index) => (
              <article className="flight-lane-item" key={flight.id}>
                <FlightCard
                  airline={flight.airline}
                  airlineIcao={flight.airline_icao_code}
                  flightNumber={flight.flight_number}
                  departure={{
                    airport: flight.departure_airport,
                    city: flight.departure_city,
                    time: flight.departure_time,
                    terminal: flight.departure_terminal
                  }}
                  arrival={{
                    airport: flight.arrival_airport,
                    city: flight.arrival_city,
                    time: flight.arrival_time,
                    terminal: flight.arrival_terminal
                  }}
                  isTransfer={flight.is_transfer}
                  layoverMinutes={flight.layover_duration_minutes}
                />
                {index === 0 && flight.departure_terminal && (() => {
                  const [hours, minutes] = flight.departure_time.split(':').map(Number);
                  const suggestedHours = hours - 3;
                  const suggestedTime = `${String(suggestedHours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
                  return (
                    <div className="arrival-suggestion">
                      Suggested arrive Terminal {flight.departure_terminal} by {suggestedTime}
                    </div>
                  );
                })()}
              </article>
            ))}
          </div>
          {trip.flights.length > 1 && (
            <div className="lane-dots lane-dots-connected" aria-hidden>
              {trip.flights.map((flight, index) => (
                <span className="lane-dot-wrap" key={`${flight.id}-${index}`}>
                  <span className={`lane-dot ${index === 0 ? 'active' : ''}`} />
                  {index < trip.flights.length - 1 && <span className="lane-link" />}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="section-title">Accommodation</div>
        <div className="swimlane">
          <div className={`swimlane-track ${accommodationCards.length === 1 ? 'single-item' : ''}`}>
            {accommodationCards.map((hotel) => (
              <article className="reservation-card" key={hotel.name}>
                <div className="card-header"><div className="card-type hotel"><HouseLine size={14} weight="bold" />Hotel</div><div className="card-status">{hotel.status}</div></div>
                <div className="hotel-info">
                  <div className="hotel-image" />
                  <div className="hotel-details">
                    <div className="hotel-name">{hotel.name}</div>
                    <div className="hotel-dates">{hotel.dates}</div>
                    <button className="btn-outline">View Details</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
          {accommodationCards.length > 1 && (
            <div className="lane-dots" aria-hidden>
              {accommodationCards.map((hotel, index) => (
                <span className={`lane-dot ${index === 0 ? 'active' : ''}`} key={`${hotel.name}-${index}`} />
              ))}
            </div>
          )}
        </div>
      </section>
      <Footer />
    </main>
  );
}
