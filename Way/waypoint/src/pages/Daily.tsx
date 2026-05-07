import { ArrowLeft, Clock, DotsThree, Plus, Pencil, Trash, Archive, ShareNetwork } from '@phosphor-icons/react';
import { useNavigate, useParams } from 'react-router-dom';
import { useState, useMemo, useEffect } from 'react';
import { useTrips, useItinerary } from '@/hooks';
import { Footer, IconButton, ConfirmDialog, DropdownMenu } from '@/components/ui';
import { ItineraryItemModal } from '@/components/features/ItineraryItemModal';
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
  const { tripId } = useParams();
  const { trips, loading, refresh, deleteTrip, archiveTrip, shareTrip } = useTrips();
  const { deleteItem, updateItem } = useItinerary();
  const trip = useMemo(() => trips.find(t => t.id === tripId), [trips, tripId]);
  const [selectedDate, setSelectedDate] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [deletingItemId, setDeletingItemId] = useState<string | null>(null);
  const [draggedItem, setDraggedItem] = useState<any>(null);
  const [showDeleteTripConfirm, setShowDeleteTripConfirm] = useState(false);
  const [showShareDialog, setShowShareDialog] = useState(false);
  const [visitorPin, setVisitorPin] = useState<string | null>(null);
  const [visibleDays, setVisibleDays] = useState(() => {
    const w = window.innerWidth;
    return w >= 1024 ? 3 : w >= 640 ? 2 : 1;
  });

  // Calculate trip dates - must be before conditional returns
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

  // Group itinerary items by date - must be before conditional returns
  const itemsByDate = useMemo(() => {
    const grouped: Record<string, any[]> = {};
    trip?.itinerary_items?.forEach((item: any) => {
      if (!grouped[item.date]) {
        grouped[item.date] = [];
      }
      grouped[item.date]!.push(item);
    });
    return grouped;
  }, [trip?.itinerary_items]);

  useEffect(() => {
    if (trip?.start_date) {
      setSelectedDate(trip.start_date);
    }
  }, [trip]);

  useEffect(() => {
    const onResize = () => {
      const w = window.innerWidth;
      setVisibleDays(w >= 1024 ? 3 : w >= 640 ? 2 : 1);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const displayDates = useMemo(() => {
    const idx = tripDates.indexOf(selectedDate);
    if (idx === -1) return [selectedDate];
    return tripDates.slice(idx, idx + visibleDays);
  }, [tripDates, selectedDate, visibleDays]);

  const handleDeleteItem = async () => {
    if (!deletingItemId) return;
    const { error } = await deleteItem(deletingItemId);
    if (!error) {
      await refresh();
      setDeletingItemId(null);
    }
  };

  const handleSaveItem = async () => {
    await refresh();
    setShowAddModal(false);
    setEditingItem(null);
  };

  const handleArchiveTrip = async () => {
    if (!tripId) return;
    const success = await archiveTrip(tripId);
    if (success) {
      navigate('/trips');
    }
  };

  const handleDeleteTrip = async () => {
    if (!tripId) return;
    const success = await deleteTrip(tripId);
    if (success) {
      navigate('/trips');
    }
  };

  const handleShareTrip = async () => {
    if (!tripId) return;
    const pin = await shareTrip(tripId);
    setVisitorPin(pin);
    setShowShareDialog(true);
  };

  if (loading) {
    return (
      <main className="daily-page">
        <p>Loading...</p>
      </main>
    );
  }

  if (!trip) {
    return (
      <main className="daily-page">
        <p>Trip not found.</p>
      </main>
    );
  }

  return (
    <main className="daily-page">
      <header className="header-section">
        <div className="nav-bar">
          <IconButton variant="ghost" onClick={() => navigate('/trips')} ariaLabel="Go back to trips">
            <ArrowLeft size={20} />
          </IconButton>
          <DropdownMenu
            trigger={
              <IconButton variant="ghost" ariaLabel="More options">
                <DotsThree size={18} weight="bold" />
              </IconButton>
            }
            items={[
              {
                label: 'Share Trip',
                icon: <ShareNetwork size={18} weight="bold" />,
                onClick: handleShareTrip,
              },
              {
                label: 'Archive',
                icon: <Archive size={18} weight="bold" />,
                onClick: handleArchiveTrip,
              },
              {
                label: 'Delete',
                icon: <Trash size={18} weight="bold" />,
                onClick: () => setShowDeleteTripConfirm(true),
                variant: 'danger',
              },
            ]}
          />
        </div>
        <h1 className="trip-title">{trip.title}.</h1>
        <div className="tabs-container">
          <button className="tab" onClick={() => navigate(`/trips/${tripId}`)}>Overview</button>
          <button className="tab active">Itinerary</button>
          <button className="tab" onClick={() => navigate(`/todo/${tripId}`)}>To-Do</button>
        </div>
      </header>

      <div className="date-selector-container">
        <div className="date-scroll">
          {tripDates.map((date) => {
            const day = getDayOfWeek(date);
            const dateNum = getDateNumber(date);
            const isActive = date === selectedDate;
            const isDisplayed = displayDates.includes(date) && !isActive;
            const hasItems = (itemsByDate[date] || []).length > 0;
            return (
              <button
                key={date}
                className={`date-pill ${isActive ? 'active' : ''} ${isDisplayed ? 'displayed' : ''} ${hasItems ? 'has-items' : ''}`}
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
          {displayDates.map((date, colIdx) => {
            const items = itemsByDate[date] || [];
            const isFirst = colIdx === 0;
            return (
              <div className={`day-column ${isFirst ? 'first' : ''}`} key={date}>
                {visibleDays > 1 && (
                  <div className="day-column-header">
                    <span className="day-column-label">{getDayOfWeek(date)}</span>
                    <span className="day-column-date">{getDateNumber(date)}</span>
                  </div>
                )}
                <div className="day-column-content">
                  {items.length === 0 ? (
                    <div className="no-items">
                      <p>No plans for this day</p>
                      <button className="add-item-btn" onClick={() => { setSelectedDate(date); setShowAddModal(true); }}>
                        <Plus size={16} weight="bold" />
                        Add Activity
                      </button>
                    </div>
                  ) : (
                    <>
                      {items.map((item, index) => (
                      <article 
                        className={`timeline-item ${draggedItem?.id === item.id ? 'dragging' : ''}`} 
                        key={item.id}
                        draggable
                        onDragStart={() => setDraggedItem(item)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={async (e) => {
                          e.preventDefault();
                          if (draggedItem && draggedItem.id !== item.id) {
                            await updateItem(draggedItem.id, { time: item.time });
                            await updateItem(item.id, { time: draggedItem.time });
                            await refresh();
                          }
                          setDraggedItem(null);
                        }}
                      >
                        <div className="time-col">
                          <div className="time-text">
                            {item.time}<br />{item.period}
                          </div>
                        </div>
                        <div className="node-col">
                          <div className="node-dot" />
                          {index < items.length - 1 && <div className="node-line" />}
                        </div>
                        <div className="content-col">
                          <div className="itinerary-card">
                            {item.image_url && (
                              <div
                                className="card-image"
                                style={{ backgroundImage: `url(${item.image_url})` }}
                              />
                            )}
                            <div className="card-actions">
                              <button className="action-btn" onClick={() => setEditingItem(item)}>
                                <Pencil size={14} weight="bold" />
                              </button>
                              <button className="action-btn danger" onClick={() => setDeletingItemId(item.id)}>
                                <Trash size={14} weight="bold" />
                              </button>
                            </div>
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
                      ))}
                      <button className="add-item-btn-inline" onClick={() => { setSelectedDate(date); setShowAddModal(true); }}>
                        <Plus size={16} weight="bold" />
                        Add Activity
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
      <Footer />
      
      <ItineraryItemModal
        isOpen={showAddModal || !!editingItem}
        onClose={() => {
          setShowAddModal(false);
          setEditingItem(null);
        }}
        onSave={handleSaveItem}
        tripId={tripId || ''}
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
      
      <ConfirmDialog
        isOpen={showDeleteTripConfirm}
        title="Delete Trip?"
        message="This action cannot be undone. All trip data including flights, itinerary, and todos will be permanently deleted."
        confirmText="Delete"
        cancelText="Cancel"
        onConfirm={handleDeleteTrip}
        onCancel={() => setShowDeleteTripConfirm(false)}
      />
      
      {showShareDialog && visitorPin && (
        <div className="share-dialog-overlay" onClick={() => setShowShareDialog(false)}>
          <div className="share-dialog" onClick={(e) => e.stopPropagation()}>
            <h3>Share Trip</h3>
            <p>Share this PIN with others to give them view-only access:</p>
            <div className="visitor-pin-display">{visitorPin}</div>
            <p className="share-hint">They can access the trip at: /visitor/{tripId}</p>
            <button className="btn-primary" onClick={() => setShowShareDialog(false)}>
              Done
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
