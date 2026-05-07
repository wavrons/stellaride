import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { useTrips } from '@/hooks';
import arrowLeftSvg from '@/icons/arrow-left-light.svg';
import dotsThreeSvg from '@/icons/dots-three-light.svg';
import {
  buildTripDetailBackgroundImage,
  SUPPORTED_IMAGE_TYPES,
  TRIP_COVER_MAX_BYTES,
  createCenteredSquareBlob,
} from '@/lib/visuals';
import './TripOverview.css';

interface TripData {
  id: string;
  title: string;
  destinations: string[];
  start_date: string;
  end_date: string;
  travelers: string[];
  cover_image_url?: string;
}

function formatDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`);
  return date.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
}

function getTravelerDisplay(travelers: string[]): string {
  if (!travelers.length) return '';
  if (travelers.length === 1) return 'You';
  if (travelers.length === 2) return `You and ${travelers[1]}`;
  return `You, ${travelers.slice(1, -1).join(', ')} and ${travelers[travelers.length - 1]}`;
}

export default function TripOverview() {
  const navigate = useNavigate();
  const { tripId = '' } = useParams();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const menuWrapRef = useRef<HTMLDivElement | null>(null);
  const [trip, setTrip] = useState<TripData | null>(null);
  const [tripIndex, setTripIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showMenu, setShowMenu] = useState(false);
  const [coverUploading, setCoverUploading] = useState(false);
  const { trips: allTrips, shareTrip, archiveTrip, deleteTrip } = useTrips();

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
      }
      setLoading(false);
    };

    if (tripId) fetchTripData();
  }, [tripId]);

  useEffect(() => {
    if (allTrips.length > 0 && tripId) {
      const idx = allTrips.findIndex(t => t.id === tripId);
      setTripIndex(idx >= 0 ? idx : 0);
    }
  }, [allTrips, tripId]);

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

  const handleShare = async () => {
    setShowMenu(false);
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

  const handlePickCover = () => {
    setShowMenu(false);
    fileInputRef.current?.click();
  };

  const handleCoverFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file || !tripId) {
      return;
    }

    if (!SUPPORTED_IMAGE_TYPES.includes(file.type)) {
      window.alert('Please upload a JPG, PNG, or WEBP image.');
      return;
    }

    if (file.size > TRIP_COVER_MAX_BYTES) {
      window.alert('Image is too large. Max file size is 8MB.');
      return;
    }

    setCoverUploading(true);

    try {
      const processedBlob = await createCenteredSquareBlob(file, 1600, 0.92);
      const filePath = `trip-covers/${tripId}-${Date.now()}.jpg`;

      const { error: uploadError } = await supabase.storage
        .from('trip-images')
        .upload(filePath, processedBlob, {
          contentType: 'image/jpeg',
          upsert: true,
        });

      if (uploadError) {
        throw uploadError;
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from('trip-images').getPublicUrl(filePath);

      const { error: updateError } = await supabase
        .from('trips')
        .update({ cover_image_url: publicUrl })
        .eq('id', tripId);

      if (updateError) {
        throw updateError;
      }

      setTrip((prev) => (prev ? { ...prev, cover_image_url: publicUrl } : prev));
    } catch (error) {
      console.error('Cover upload failed:', error);
      window.alert('Unable to update cover image right now. Please try again.');
    } finally {
      setCoverUploading(false);
    }
  };

  const handleRemoveCover = async () => {
    if (!tripId) return;
    setShowMenu(false);

    const { error } = await supabase
      .from('trips')
      .update({ cover_image_url: null })
      .eq('id', tripId);

    if (error) {
      window.alert('Unable to remove trip cover right now.');
      return;
    }

    setTrip((prev) => (prev ? { ...prev, cover_image_url: undefined } : prev));
  };

  const handleArchive = async () => {
    if (!tripId) return;
    setShowMenu(false);

    const success = await archiveTrip(tripId);
    if (success) {
      navigate('/trips');
    }
  };

  const handleDelete = async () => {
    if (!tripId) return;
    setShowMenu(false);

    const confirmed = window.confirm('Delete this trip permanently? This action cannot be undone.');
    if (!confirmed) {
      return;
    }

    const success = await deleteTrip(tripId);
    if (success) {
      navigate('/trips');
    }
  };

  if (loading) {
    return (
      <main className="to-page">
        <div className="to-bg" style={{ backgroundImage: buildTripDetailBackgroundImage() }} />
        <div className="to-gradient" />
        <div className="to-content"><p style={{ color: '#F5F5F7' }}>Loading...</p></div>
      </main>
    );
  }

  if (!trip) {
    return (
      <main className="to-page">
        <div className="to-bg" style={{ backgroundImage: buildTripDetailBackgroundImage() }} />
        <div className="to-gradient" />
        <div className="to-content">
          <p style={{ color: '#F5F5F7' }}>Trip not found.</p>
          <button onClick={() => navigate('/trips')} className="to-back-link">Back to trips</button>
        </div>
      </main>
    );
  }

  const volNumber = String(tripIndex + 1).padStart(3, '0');

  return (
    <main className="to-page">
      {/* Background image layer */}
      <div
        className="to-bg"
        style={{
          backgroundImage: buildTripDetailBackgroundImage(trip.cover_image_url),
        }}
      />
      {/* Dark gradient overlay */}
      <div className="to-gradient" />

      {/* Content */}
      <div className="to-content">
        {/* Header: back + VOL. 001 + avatar */}
        <header className="to-header">
          <div className="to-header-left">
            <button className="to-back" onClick={() => navigate('/trips')} aria-label="Back">
              <img src={arrowLeftSvg} alt="" width={24} height={24} />
            </button>
            <h1 className="to-vol-header">VOL. {volNumber}</h1>
          </div>
          <div className="to-header-right">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="to-cover-input"
              onChange={handleCoverFileChange}
            />
            <div className="to-menu-wrap" ref={menuWrapRef}>
              <button
                className="to-dots-btn"
                onClick={() => setShowMenu((prev) => !prev)}
                aria-label="Trip options"
                disabled={coverUploading}
              >
                <img src={dotsThreeSvg} alt="" width={35} height={35} />
              </button>

              {showMenu && (
                <div className="to-dropdown">
                  <button onClick={handlePickCover}>
                    {coverUploading ? 'Uploading cover...' : 'Upload cover'}
                  </button>
                  <button onClick={handleRemoveCover} disabled={!trip.cover_image_url}>
                    Remove cover
                  </button>
                  <button onClick={handleArchive}>Archive</button>
                  <button className="to-dropdown-danger" onClick={handleDelete}>Delete</button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Info card */}
        <div className="to-info-card">
          {/* VOL label */}
          <span className="to-card-vol">VOL. {volNumber}</span>

          {/* Cover image */}
          {trip.cover_image_url && (
            <div
              className="to-card-cover"
              style={{ backgroundImage: `url('${trip.cover_image_url}')` }}
            />
          )}

          {/* Trip title */}
          <h2 className="to-card-title">{trip.title}</h2>

          {/* Meta grid */}
          <div className="to-meta-grid">
            <div className="to-meta-item">
              <span className="to-meta-label">City</span>
              <span className="to-meta-value">{trip.destinations.join(' & ')}</span>
            </div>
            <div className="to-meta-item">
              <span className="to-meta-label">Travellers</span>
              <span className="to-meta-value">{getTravelerDisplay(trip.travelers)}</span>
            </div>
            <div className="to-meta-item">
              <span className="to-meta-label">Dates</span>
              <span className="to-meta-value">
                {formatDate(trip.start_date)} ~ {formatDate(trip.end_date)}
              </span>
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="to-actions">
          <button className="to-btn to-btn-secondary" onClick={handleShare}>
            Share
          </button>
          <button className="to-btn to-btn-primary" onClick={() => navigate(`/trips/${trip.id}/overview`)}>
            View Itinerary
          </button>
        </div>
      </div>

      {/* Bottom scroll edge */}
      <div className="to-scroll-edge" />
    </main>
  );
}
