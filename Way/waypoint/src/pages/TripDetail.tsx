import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { useTrips } from '@/hooks';
import { ConfirmDialog, TripDetailSkeleton } from '@/components/ui';
import { FlightCard } from '@/components/features/FlightCard';
import { HotelCard } from '@/components/features/HotelCard';
import { buildTripDetailBackgroundImage } from '@/lib/visuals';
import arrowLeftSvg from '@/icons/arrow-left-light.svg';
import dotsThreeSvg from '@/icons/dots-three-light.svg';
import calendarDotsSvg from '@/icons/calendar-dots-light.svg';
import globeStandSvg from '@/icons/globe-stand-light.svg';
import usersSvg from '@/icons/users-light.svg';
import './TripDetail.css';

interface TripData {
  id: string;
  title: string;
  destinations: string[];
  start_date: string;
  end_date: string;
  travelers: string[];
  cover_image_url?: string;
}

interface FlightData {
  id: string;
  airline: string;
  airline_icao_code: string;
  flight_number: string;
  departure_airport: string;
  departure_city: string;
  departure_time: string;
  departure_terminal?: string;
  arrival_airport: string;
  arrival_city: string;
  arrival_time: string;
  arrival_terminal?: string;
  is_transfer: boolean;
  layover_duration_minutes?: number;
}

interface AccommodationData {
  id: string;
  name: string;
  check_in: string;
  check_out: string;
  nights: number;
  address?: string;
  confirmation_code?: string;
}

function formatDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`);
  return date.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
}

function formatFlightDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function getTravelerDisplay(travelers: string[]): string {
  if (!travelers.length) return '';
  if (travelers.length === 1) return 'You';
  if (travelers.length === 2) return `You and ${travelers[1]}`;
  return `You, ${travelers.slice(1, -1).join(', ')} and ${travelers[travelers.length - 1]}`;
}

export default function TripDetail() {
  const navigate = useNavigate();
  const { tripId = '' } = useParams();
  const menuWrapRef = useRef<HTMLDivElement | null>(null);
  const [trip, setTrip] = useState<TripData | null>(null);
  const [flights, setFlights] = useState<FlightData[]>([]);
  const [accommodations, setAccommodations] = useState<AccommodationData[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [activeFlightIdx, setActiveFlightIdx] = useState(0);
  const [activeHotelIdx, setActiveHotelIdx] = useState(0);
  const [showMenu, setShowMenu] = useState(false);
  const flightTrackRef = useRef<HTMLDivElement>(null);
  const hotelTrackRef = useRef<HTMLDivElement>(null);
  const { deleteTrip, shareTrip, archiveTrip } = useTrips();

  useEffect(() => {
    const fetchTripData = async () => {
      setLoading(true);
      const { data: tripData, error: tripError } = await supabase
        .from('trips')
        .select('*')
        .eq('id', tripId)
        .single();

      if (!tripError && tripData) {
        setTrip(tripData);

        const { data: flightsData } = await supabase
          .from('flights')
          .select('*')
          .eq('trip_id', tripId);
        if (flightsData) setFlights(flightsData);

        const { data: accommodationsData } = await supabase
          .from('accommodations')
          .select('*')
          .eq('trip_id', tripId)
          .order('check_in', { ascending: true });
        if (accommodationsData) setAccommodations(accommodationsData);
      }
      setLoading(false);
    };

    if (tripId) fetchTripData();
  }, [tripId]);

  useEffect(() => {
    if (!showMenu) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (menuWrapRef.current?.contains(target)) {
        return;
      }
      setShowMenu(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowMenu(false);
      }
    };

    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [showMenu]);

  const handleDelete = async () => {
    if (!tripId) return;
    const success = await deleteTrip(tripId);
    if (success) navigate('/trips');
  };

  const handleArchive = async () => {
    if (!tripId) return;
    const success = await archiveTrip(tripId);
    if (success) navigate('/trips');
  };

  const handleShare = async () => {
    if (!tripId) return;
    const pin = await shareTrip(tripId);
    if (pin) {
      const url = `${window.location.origin}/visitor/${tripId}`;
      try {
        await navigator.clipboard.writeText(url);
        alert(`Share URL copied!\nVisitor PIN: ${pin}`);
      } catch {
        alert(`Share URL: ${url}\nVisitor PIN: ${pin}`);
      }
    }
  };

  const handleFlightScroll = () => {
    const el = flightTrackRef.current;
    if (!el || flights.length <= 1) return;
    const cardWidth = el.scrollWidth / flights.length;
    const idx = Math.round(el.scrollLeft / cardWidth);
    setActiveFlightIdx(idx);
  };

  const handleHotelScroll = () => {
    const el = hotelTrackRef.current;
    if (!el || accommodations.length <= 1) return;
    const cardWidth = el.scrollWidth / accommodations.length;
    const idx = Math.round(el.scrollLeft / cardWidth);
    setActiveHotelIdx(idx);
  };

  if (loading) {
    return (
      <main className="td-page">
        <div className="td-bg" style={{ backgroundImage: buildTripDetailBackgroundImage() }} />
        <div className="td-gradient" />
        <div className="td-content"><TripDetailSkeleton /></div>
      </main>
    );
  }

  if (!trip) {
    return (
      <main className="td-page">
        <div className="td-bg" style={{ backgroundImage: buildTripDetailBackgroundImage() }} />
        <div className="td-gradient" />
        <div className="td-content">
          <p style={{ color: '#F5F5F7' }}>Trip not found.</p>
          <button onClick={() => navigate('/trips')} className="td-back-link">Back to trips</button>
        </div>
      </main>
    );
  }

  return (
    <main className="td-page">
      {/* Background image layer */}
      <div
        className="td-bg"
        style={{
          backgroundImage: buildTripDetailBackgroundImage(trip.cover_image_url),
        }}
      />
      {/* Dark gradient overlay — darker than Trips page */}
      <div className="td-gradient" />

      {/* Content */}
      <div className="td-content">
        {/* Fixed zone: header + title + tabs */}
        <div className="td-fixed">
        <div className="td-fixed-inner">
        <header className="td-header">
          <button className="td-back" onClick={() => navigate(`/trips/${tripId}`)} aria-label="Back">
            <img src={arrowLeftSvg} alt="" width={24} height={24} />
          </button>
          <div className="td-header-right">
            <div className="td-menu-wrap" ref={menuWrapRef}>
              <button
                className="td-dots-btn"
                onClick={() => setShowMenu(!showMenu)}
                aria-label="More options"
              >
                <img src={dotsThreeSvg} alt="" width={35} height={35} />
              </button>
              {showMenu && (
                <div className="td-dropdown">
                  <button onClick={handleShare}>Share Trip</button>
                  <button onClick={handleArchive}>Archive</button>
                  <button className="td-dropdown-danger" onClick={() => setShowDeleteConfirm(true)}>Delete</button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Trip title */}
        <h1 className="td-title">{trip.title}</h1>

        {/* Tab bar: Overview (active) | Itinerary | To-Do */}
        <div className="td-tab-bar">
          <div className="td-tab-active">Overview</div>
          <div className="td-tab" onClick={() => navigate(`/trips/${trip.id}/itinerary`)}>Itinerary</div>
          <div className="td-tab" onClick={() => navigate(`/todo/${trip.id}`)}>To-Do</div>
        </div>
        </div>
        </div>

        {/* Scrollable content zone */}
        <div className="td-scroll">
        {/* Info pills */}
        <div className="td-pills">
          <div className="td-pill">
            <img src={calendarDotsSvg} alt="" className="td-pill-icon" />
            <span>{formatDate(trip.start_date)}~ {formatDate(trip.end_date)}</span>
          </div>
          <div className="td-pill">
            <img src={usersSvg} alt="" className="td-pill-icon" />
            <span>{getTravelerDisplay(trip.travelers)}</span>
          </div>
          <div className="td-pill">
            <img src={globeStandSvg} alt="" className="td-pill-icon" />
            <span>{trip.destinations.join(' and ')}</span>
          </div>
        </div>

        {/* Flight cards swimlane */}
        {flights.length > 0 && (
          <div className="td-flights">
            <div
              className="td-flight-track"
              ref={flightTrackRef}
              onScroll={handleFlightScroll}
            >
              {flights.map((flight) => (
                <div className="td-flight-item" key={flight.id}>
                  <FlightCard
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
                    date={formatFlightDate(trip.start_date)}
                  />
                </div>
              ))}
            </div>
            {flights.length > 1 && (
              <div className="td-page-dots">
                {flights.map((_, i) => (
                  <span
                    key={i}
                    className={`td-dot ${i === activeFlightIdx ? 'active' : ''}`}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Hotel cards swimlane */}
        {accommodations.length > 0 && (
          <div className="td-hotels">
            <div
              className="td-hotel-track"
              ref={hotelTrackRef}
              onScroll={handleHotelScroll}
            >
              {accommodations.map((acc) => (
                <div className="td-hotel-item" key={acc.id}>
                  <HotelCard
                    name={acc.name}
                    address={acc.address || ''}
                    checkIn={formatDate(acc.check_in)}
                    checkOut={formatDate(acc.check_out)}
                    nights={acc.nights}
                  />
                </div>
              ))}
            </div>
            {accommodations.length > 1 && (
              <div className="td-page-dots">
                {accommodations.map((_, i) => (
                  <span
                    key={i}
                    className={`td-dot ${i === activeHotelIdx ? 'active' : ''}`}
                  />
                ))}
              </div>
            )}
          </div>
        )}
        </div>
      </div>

      {/* Bottom scroll edge */}
      <div className="td-scroll-edge" />

      <ConfirmDialog
        isOpen={showDeleteConfirm}
        title="Delete Trip?"
        message="This action cannot be undone. All trip data including flights, itinerary, and todos will be permanently deleted."
        confirmText="Delete"
        cancelText="Cancel"
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </main>
  );
}
