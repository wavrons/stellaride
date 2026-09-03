import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { useTrips, useItinerary } from '@/hooks';
import { ConfirmDialog, ItinerarySkeleton } from '@/components/ui';
import { ActivityCard, type ActivityCategory } from '@/components/features/ActivityCard';
import { ItineraryItemModal } from '@/components/features/ItineraryItemModal';
import { buildTripDetailBackgroundImage } from '@/lib/visuals';
import arrowLeftSvg from '@/icons/arrow-left-light.svg';
import dotsThreeSvg from '@/icons/dots-three-light.svg';
import plusCircleSvg from '@/icons/plus-circle-light.svg';
import './Itinerary.css';

interface TripData {
  id: string;
  title: string;
  destinations: string[];
  start_date: string;
  end_date: string;
  travelers: string[];
  cover_image_url?: string;
}

interface ItineraryItemData {
  id: string;
  date: string;
  time: string;
  period: string;
  category: string;
  name: string;
  description: string;
  duration: string;
  image_url?: string;
}

function getDayOfWeek(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`);
  return date.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
}

function getDateNumber(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`);
  return date.getDate().toString();
}

function formatTime(time: string, _period: string): string {
  const parts = time.split(':');
  let hours = parseInt(parts[0], 10);
  const minutes = parts[1] || '00';
  if (isNaN(hours)) return time;
  const suffix = hours >= 12 ? 'PM' : 'AM';
  if (hours > 12) hours -= 12;
  if (hours === 0) hours = 12;
  return `${hours}:${minutes} ${suffix}`;
}

export default function Itinerary() {
  const navigate = useNavigate();
  const { tripId = '' } = useParams();
  const menuWrapRef = useRef<HTMLDivElement | null>(null);
  const [trip, setTrip] = useState<TripData | null>(null);
  const [items, setItems] = useState<ItineraryItemData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState('');
  const [showMenu, setShowMenu] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [deletingItemId, setDeletingItemId] = useState<string | null>(null);
  const { deleteTrip, shareTrip, archiveTrip } = useTrips();
  const { deleteItem } = useItinerary();

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      const { data: tripData } = await supabase
        .from('trips')
        .select('*')
        .eq('id', tripId)
        .single();

      if (tripData) {
        setTrip(tripData as TripData);
        if (!selectedDate && tripData.start_date) {
          setSelectedDate(tripData.start_date);
        }
      }

      const { data: itemData } = await supabase
        .from('itinerary_items')
        .select('*')
        .eq('trip_id', tripId)
        .order('time', { ascending: true });

      if (itemData) setItems(itemData as ItineraryItemData[]);
      setLoading(false);
    };
    fetchData();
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

  const tripDates = useMemo(() => {
    if (!trip?.start_date || !trip?.end_date) return [];
    const dates: string[] = [];
    const start = new Date(`${trip.start_date}T00:00:00`);
    const end = new Date(`${trip.end_date}T00:00:00`);
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      dates.push(d.toISOString().split('T')[0]);
    }
    return dates;
  }, [trip?.start_date, trip?.end_date]);

  const filteredItems = useMemo(() => {
    return items.filter(item => item.date === selectedDate);
  }, [items, selectedDate]);

  const handleDeleteItem = async () => {
    if (!deletingItemId) return;
    const { error } = await deleteItem(deletingItemId);
    if (!error) {
      setItems(prev => prev.filter(i => i.id !== deletingItemId));
      setDeletingItemId(null);
    }
  };

  const handleSaveItem = async () => {
    // Re-fetch items after save
    const { data } = await supabase
      .from('itinerary_items')
      .select('*')
      .eq('trip_id', tripId)
      .order('time', { ascending: true });
    if (data) setItems(data as ItineraryItemData[]);
    setShowAddModal(false);
    setEditingItem(null);
  };

  const handleShare = async () => {
    setShowMenu(false);
    await shareTrip(tripId);
  };
  const handleArchive = async () => {
    setShowMenu(false);
    const success = await archiveTrip(tripId);
    if (success) navigate('/trips');
  };
  const handleDelete = async () => {
    setShowMenu(false);
    const success = await deleteTrip(tripId);
    if (success) navigate('/trips');
  };

  if (loading) {
    return (
      <main className="it-page">
        <div className="it-bg" style={{ backgroundImage: buildTripDetailBackgroundImage() }} />
        <div className="it-gradient" />
        <div className="it-content"><ItinerarySkeleton /></div>
      </main>
    );
  }

  if (!trip) {
    return (
      <main className="it-page">
        <div className="it-bg" style={{ backgroundImage: buildTripDetailBackgroundImage() }} />
        <div className="it-gradient" />
        <div className="it-content">
          <p style={{ color: '#F5F5F7' }}>Trip not found.</p>
          <button className="it-back-link" onClick={() => navigate('/trips')}>Back to Trips</button>
        </div>
      </main>
    );
  }

  return (
    <main className="it-page">
      <div
        className="it-bg"
        style={{
          backgroundImage: buildTripDetailBackgroundImage(trip.cover_image_url),
        }}
      />
      <div className="it-gradient" />

      <div className="it-content">
        {/* Fixed zone: header + title + tabs */}
        <div className="it-fixed">
        <div className="it-fixed-inner">
        <header className="it-header">
          <button className="it-back" onClick={() => navigate(`/trips/${tripId}`)} aria-label="Back">
            <img src={arrowLeftSvg} alt="" width={24} height={24} />
          </button>
          <div className="it-header-right">
            <div className="it-menu-wrap" ref={menuWrapRef}>
              <button className="it-dots-btn" onClick={() => setShowMenu(!showMenu)} aria-label="More options">
                <img src={dotsThreeSvg} alt="" width={35} height={35} />
              </button>
              {showMenu && (
                <div className="it-dropdown">
                  <button onClick={handleShare}>Share</button>
                  <button onClick={handleArchive}>Archive</button>
                  <button className="it-dropdown-danger" onClick={handleDelete}>Delete Trip</button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Trip title */}
        <h1 className="it-title">{trip.title}</h1>

        {/* Tab bar — Itinerary active */}
        <div className="it-tab-bar">
          <div className="it-tab" onClick={() => navigate(`/trips/${tripId}/overview`)}>Overview</div>
          <div className="it-tab-active">Itinerary</div>
          <div className="it-tab" onClick={() => navigate(`/todo?tripId=${tripId}`)}>To-Do</div>
        </div>
        </div>
        </div>

        {/* Scrollable content zone */}
        <div className="it-scroll">
        {/* Day selector pills */}
        <div className="it-days">
          {tripDates.map((date) => {
            const isSelected = date === selectedDate;
            const hasItems = items.some(i => i.date === date);
            return (
              <button
                key={date}
                className={`it-day ${isSelected ? 'selected' : ''} ${hasItems && !isSelected ? 'has-items' : ''}`}
                onClick={() => setSelectedDate(date)}
              >
                <span className="it-day-label">{getDayOfWeek(date)}</span>
                <span className="it-day-num">{getDateNumber(date)}</span>
              </button>
            );
          })}
        </div>

        {/* Activity cards */}
        <div className="it-cards">
          {filteredItems.length === 0 ? (
            <div className="it-empty">
              <p>No activities planned for this day</p>
            </div>
          ) : (
            filteredItems.map((item) => (
              <ActivityCard
                key={item.id}
                time={formatTime(item.time, item.period)}
                category={(item.category?.toLowerCase() || 'others') as ActivityCategory}
                title={item.name}
                description={item.description}
                duration={item.duration}
                onEdit={() => setEditingItem(item)}
                onDelete={() => setDeletingItemId(item.id)}
              />
            ))
          )}
        </div>

        {/* Add activity button */}
        <button className="it-add-btn" onClick={() => setShowAddModal(true)}>
          <img src={plusCircleSvg} alt="" width={20} height={20} />
          <span>Add Activity</span>
        </button>
        </div>
      </div>

      {/* Bottom scroll edge */}
      <div className="it-scroll-edge" />

      <ItineraryItemModal
        isOpen={showAddModal || !!editingItem}
        onClose={() => { setShowAddModal(false); setEditingItem(null); }}
        onSave={handleSaveItem}
        tripId={tripId}
        date={selectedDate}
        item={editingItem}
      />

      <ConfirmDialog
        isOpen={!!deletingItemId}
        title="Delete Activity?"
        message="This activity will be permanently removed from your itinerary."
        confirmText="Delete"
        cancelText="Cancel"
        onConfirm={handleDeleteItem}
        onCancel={() => setDeletingItemId(null)}
      />
    </main>
  );
}
