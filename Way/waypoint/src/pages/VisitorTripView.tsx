import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye } from '@phosphor-icons/react';
import { getTripById } from '@/data/sampleTrips';
import { IconButton, Footer } from '@/components/ui';
import { FlightCard } from '@/components/features/FlightCard';
import './VisitorTripView.css';

function toDisplayDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`);
  return date.toLocaleDateString('en-US', { month: 'short', day: '2-digit' }).toUpperCase();
}

export default function VisitorTripView() {
  const navigate = useNavigate();
  const { tripId = '' } = useParams();
  const trip = getTripById(tripId);
  const [activeTab, setActiveTab] = useState<'overview' | 'itinerary'>('overview');

  if (!trip) {
    return (
      <main className="visitor-trip-page">
        <p>Trip not found.</p>
      </main>
    );
  }

  const itineraryByDate = trip.itinerary?.reduce((acc, item) => {
    if (!acc[item.date]) {
      acc[item.date] = [];
    }
    acc[item.date].push(item);
    return acc;
  }, {} as Record<string, typeof trip.itinerary>) || {};

  const dates = Object.keys(itineraryByDate).sort();

  return (
    <main className="visitor-trip-page">
      <header className="visitor-header">
        <IconButton variant="ghost" onClick={() => navigate(`/visitor/${tripId}`)} ariaLabel="Go back">
          <ArrowLeft size={20} />
        </IconButton>
        <div className="visitor-badge">
          <Eye size={16} weight="bold" />
          <span>Visitor View</span>
        </div>
        <div style={{ width: 40 }} />
      </header>

      <div className="visitor-trip-info">
        <h1 className="visitor-trip-title">{trip.title}.</h1>
        <div className="visitor-trip-dates">
          {trip.startDate && trip.endDate && (
            <>{toDisplayDate(trip.startDate)} — {toDisplayDate(trip.endDate)}, {trip.startDate.slice(0, 4)}</>
          )}
        </div>
      </div>

      <div className="visitor-tabs">
        <button
          className={`visitor-tab ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button
          className={`visitor-tab ${activeTab === 'itinerary' ? 'active' : ''}`}
          onClick={() => setActiveTab('itinerary')}
        >
          Itinerary
        </button>
      </div>

      <div className="visitor-content">
        {activeTab === 'overview' && (
          <div className="visitor-overview">
            <section className="visitor-section">
              <h2 className="section-title">Destinations</h2>
              <div className="destinations-list">
                {trip.destinations.map((dest, idx) => (
                  <div key={idx} className="destination-item">
                    {dest}
                  </div>
                ))}
              </div>
            </section>

            <section className="visitor-section">
              <h2 className="section-title">Travelers</h2>
              <div className="travelers-list">
                {trip.travelers.map((traveler, idx) => (
                  <div key={idx} className="traveler-item">
                    {traveler}
                  </div>
                ))}
              </div>
            </section>

            {trip.flights && trip.flights.length > 0 && (
              <section className="visitor-section">
                <h2 className="section-title">Flights</h2>
                <div className="flights-list">
                  {trip.flights.map((flight) => (
                    <FlightCard
                      key={flight.id}
                      airline={flight.airline}
                      airlineIcao={flight.airline_icao_code}
                      flightNumber={flight.flight_number}
                      departure={{
                        airport: flight.departure_airport,
                        city: flight.departure_city,
                        time: flight.departure_time,
                        terminal: flight.departure_terminal,
                      }}
                      arrival={{
                        airport: flight.arrival_airport,
                        city: flight.arrival_city,
                        time: flight.arrival_time,
                        terminal: flight.arrival_terminal,
                      }}
                      isTransfer={flight.is_transfer}
                      layoverMinutes={flight.layover_duration_minutes}
                    />
                  ))}
                </div>
              </section>
            )}

            <div className="visitor-notice">
              <p>You are viewing this trip in read-only mode.</p>
              <p>Contact the trip owner for full access.</p>
            </div>
          </div>
        )}

        {activeTab === 'itinerary' && (
          <div className="visitor-itinerary">
            {dates.length > 0 ? (
              dates.map((date) => (
                <section key={date} className="visitor-day-section">
                  <h2 className="day-title">{toDisplayDate(date)}</h2>
                  <div className="day-timeline">
                    {itineraryByDate[date]?.map((item) => (
                      <div key={item.id} className="timeline-item">
                        <div className="timeline-time">
                          <span className="time-value">{item.time}</span>
                          <span className="time-period">{item.period}</span>
                        </div>
                        <div className="timeline-content">
                          <div className="timeline-category">{item.category}</div>
                          <h3 className="timeline-title">{item.name}</h3>
                          {item.description && (
                            <p className="timeline-description">{item.description}</p>
                          )}
                          {item.duration && (
                            <div className="timeline-duration">{item.duration}</div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ))
            ) : (
              <div className="empty-state">
                <p>No itinerary items available.</p>
              </div>
            )}

            <div className="visitor-notice">
              <p>You are viewing this trip in read-only mode.</p>
              <p>Comments and todos are not available in visitor view.</p>
            </div>
          </div>
        )}
      </div>

      <Footer />
    </main>
  );
}
