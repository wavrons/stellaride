import { ArrowLeft, Clock, DotsThree } from '@phosphor-icons/react';
import { useNavigate, useParams } from 'react-router-dom';
import { useState, useMemo } from 'react';
import { getTripById } from '@/data/sampleTrips';
import { Footer, IconButton } from '@/components/ui';
import './Daily.css';

function getDayOfWeek(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`);
  return date.toLocaleDateString('en-US', { weekday: 'short' });
}

function getDateNumber(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`);
  return date.getDate().toString();
}

export default function Daily() {
  const navigate = useNavigate();
  const { tripId = 'trip-tokyo-osaka' } = useParams();
  const trip = getTripById(tripId);
  const [selectedDate, setSelectedDate] = useState(trip?.startDate || '');

  if (!trip) {
    return (
      <main className="daily-page">
        <p>Trip not found.</p>
      </main>
    );
  }

  const tripDates = useMemo(() => {
    const dates: string[] = [];
    const start = new Date(`${trip.startDate}T00:00:00`);
    const end = new Date(`${trip.endDate}T00:00:00`);
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      dates.push(d.toISOString().split('T')[0]);
    }
    return dates;
  }, [trip.startDate, trip.endDate]);

  const itemsByDate = useMemo(() => {
    const grouped: Record<string, typeof trip.itinerary> = {};
    trip.itinerary?.forEach(item => {
      if (!grouped[item.date]) {
        grouped[item.date] = [];
      }
      grouped[item.date]!.push(item);
    });
    return grouped;
  }, [trip.itinerary]);

  return (
    <main className="daily-page">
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
        <div className="tabs-container">
          <button className="tab" onClick={() => navigate(`/trips/${tripId}`)}>Overview</button>
          <button className="tab active">Itinerary</button>
          <button className="tab" onClick={() => navigate(`/todo?tripId=${tripId}`)}>To-Do</button>
        </div>
      </header>

      <div className="date-selector-container">
        <div className="date-scroll">
          {tripDates.map((date, idx) => {
            const day = getDayOfWeek(date);
            const dateNum = getDateNumber(date);
            const selectedIndex = tripDates.indexOf(selectedDate);
            const isActive = date === selectedDate;
            const isFollowing = idx > selectedIndex && idx <= selectedIndex + 2;
            return (
              <button
                key={date}
                className={`date-pill ${isActive ? 'active' : ''} ${isFollowing ? 'following' : ''}`}
                onClick={() => setSelectedDate(date)}
              >
                <span className="day">{day}</span>
                <span className="date">{dateNum}</span>
              </button>
            );
          })}
        </div>
      </div>

      <section className="timeline-section">
        <div className="days-grid">
          {(() => {
            const selectedIndex = tripDates.indexOf(selectedDate);
            const displayDates = tripDates.slice(selectedIndex, selectedIndex + 3);
            return displayDates.map((date, idx) => {
              const items = itemsByDate[date] || [];
              const isFirst = idx === 0;
              return (
                <div className={`day-column ${isFirst ? 'first' : ''}`} key={date}>
                {items.length === 0 ? (
                  <div className="no-items">No plans</div>
                ) : (
                  items.map((item, index) => (
                    <article className={`timeline-item ${index === 1 ? 'active' : ''}`} key={item.id}>
                      <div className="time-col">
                        <div className={`time-text ${index === 1 ? 'active-text' : ''}`}>
                          {item.time}<br />{item.period}
                        </div>
                      </div>
                      <div className="node-col">
                        <div className="node-dot" />
                        {index < items.length - 1 && <div className="node-line" />}
                      </div>
                      <div className="content-col">
                        <div className={`itinerary-card ${index === 1 ? 'active-card' : ''}`}>
                          {item.imageUrl && (
                            <div
                              className="card-image"
                              style={{ backgroundImage: `url(${item.imageUrl})` }}
                            />
                          )}
                          <span className="meta-tag">{item.category}</span>
                          <div className="place-name">{item.name}</div>
                          <div className="place-desc">{item.description}</div>
                          <div className="duration-badge">
                            <Clock size={12} weight="bold" />
                            {item.duration}
                          </div>
                        </div>
                      </div>
                    </article>
                  ))
                )}
              </div>
            );
          });
          })()}
        </div>
      </section>
      <Footer />
    </main>
  );
}
