import { ArrowRight, UploadSimple } from '@phosphor-icons/react';
import { useNavigate } from 'react-router-dom';
import { sampleTrips } from '@/data/sampleTrips';
import { useState, useEffect, useRef, type CSSProperties } from 'react';
import springTripImage from '../../../2_local-img/deltaworks-cherry-blossoms-301253_1920.jpg';
import cityTripImage from '../../../2_local-img/binmassam-tokyo-4807294_1920.jpg';
import './Trips.css';

export default function Trips() {
  const navigate = useNavigate();
  const COLLAPSED_TRANSLATE = 0;
  const HERO_ANIM_MS = 700;
  const [currentTripIndex, setCurrentTripIndex] = useState(0);
  const [nextTripIndex, setNextTripIndex] = useState<number | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [sheetState, setSheetState] = useState<'collapsed' | 'prompted' | 'expanded'>('collapsed');
  const [sheetTranslate, setSheetTranslate] = useState(COLLAPSED_TRANSLATE);
  const [isDragging, setIsDragging] = useState(false);
  const [isDesktop, setIsDesktop] = useState(() => {
    const desktop = window.innerWidth >= 641;
    console.log('[Trips] Initial desktop check:', window.innerWidth, 'isDesktop:', desktop);
    return desktop;
  });
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const startY = useRef(0);
  const currentTranslate = useRef(COLLAPSED_TRANSLATE);
  const tripIndexRef = useRef(0);
  const pointerTravelRef = useRef(0);
  const promptTimeoutRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    tripIndexRef.current = currentTripIndex;
  }, [currentTripIndex]);

  useEffect(() => {
    return () => {
      if (promptTimeoutRef.current) {
        window.clearTimeout(promptTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 641);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    let revealTimeout: number | undefined;

    const interval = setInterval(() => {
      const nextIndex = (tripIndexRef.current + 1) % sampleTrips.length;
      setIsAnimating(true);
      setNextTripIndex(nextIndex);

      revealTimeout = window.setTimeout(() => {
        setCurrentTripIndex(nextIndex);
        setNextTripIndex(null);
        setIsAnimating(false);
      }, HERO_ANIM_MS);
    }, 15000);

    return () => {
      clearInterval(interval);
      if (revealTimeout) {
        window.clearTimeout(revealTimeout);
      }
    };
  }, []);

  const currentTrip = sampleTrips[currentTripIndex];
  const visualSheetState = isDesktop ? 'expanded' : sheetState;
  const isSheetExpanded = isDesktop || sheetState === 'expanded';
  const tripBackgrounds = [
    springTripImage,
    cityTripImage,
  ];

  const getCityDisplay = (trip: typeof currentTrip) => {
    if (!trip || trip.destinations.length === 0) return 'No destination';
    const mainCity = trip.destinations[0];
    const remaining = trip.destinations.length - 1;
    return remaining > 0 ? `${mainCity} and ${remaining} more` : mainCity;
  };

  const getTravelerDisplay = (trip: typeof currentTrip) => {
    if (!trip || trip.travelers.length === 0) return 'No travelers';
    if (trip.travelers.length === 1) return 'Solo';
    return `w/ ${trip.travelers.slice(1).join(', ')}`;
  };

  const getLongestFlightAirline = (trip: typeof currentTrip) => {
    if (!trip || trip.flights.length === 0) return 'No flights';
    const longestFlight = trip.flights.reduce((longest, flight) => {
      const currentDuration = flight.layover_duration_minutes || 0;
      const longestDuration = longest.layover_duration_minutes || 0;
      return currentDuration > longestDuration ? flight : longest;
    }, trip.flights[0]);
    return longestFlight.airline;
  };

  const handleDownloadTemplate = () => {
    const template = [
      '# Trip Itinerary',
      '',
      '## Destination',
      '- City: Tokyo',
      '- Dates: 2026-04-01 to 2026-04-07',
      '',
      '## Plan',
      '- Day 1: Arrival and check-in',
      '- Day 2: City exploration',
      '- Day 3: Free day',
    ].join('\n');

    const blob = new Blob([template], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'trip-template.md';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="trips-page">
      <section
        className="mobile-hero"
      >
        <div
          className={`hero-bg-layer current ${isAnimating ? 'animate-out' : ''}`}
          style={{
            backgroundImage: `linear-gradient(to bottom, rgba(0, 0, 0, 0.3) 0%, rgba(0, 0, 0, 0.7) 60%, rgba(0, 0, 0, 0.9) 100%), url('${tripBackgrounds[currentTripIndex] || tripBackgrounds[0]}')`
          }}
        />
        {nextTripIndex !== null && (
          <div
            className={`hero-bg-layer next ${isAnimating ? 'animate-in' : ''}`}
            style={{
              backgroundImage: `linear-gradient(to bottom, rgba(0, 0, 0, 0.3) 0%, rgba(0, 0, 0, 0.7) 60%, rgba(0, 0, 0, 0.9) 100%), url('${tripBackgrounds[nextTripIndex] || tripBackgrounds[0]}')`
            }}
          />
        )}
        <nav className="mobile-nav">
          <div className="vertical-label-mobile">
            <span className={`trip-label ${isAnimating ? 'trip-hidden' : 'slide-in'}`}>
              VOL. {String(currentTripIndex + 1).padStart(3, '0')}
            </span>
          </div>
          <div className="user-avatar-mobile" onClick={() => navigate('/profile')} />
        </nav>

        <div className="hero-content">
          <h1 className={isAnimating ? 'content-hidden' : 'fade-in'}>
            {currentTrip?.title || 'Beyond the Horizon'}
          </h1>
          <div className={`mobile-meta ${isAnimating ? 'content-hidden' : 'fade-in'}`}>
            <div className="meta-item">
              <div className="label">City</div>
              <div className="value">{getCityDisplay(currentTrip)}</div>
            </div>
            <div className="meta-item">
              <div className="label">Travelers</div>
              <div className="value">{getTravelerDisplay(currentTrip)}</div>
            </div>
            <div className="meta-item">
              <div className="label">Airline</div>
              <div className="value">{getLongestFlightAirline(currentTrip)}</div>
            </div>
          </div>
        </div>

        <div className="cards-container">
          <div className="horizontal-scroll">
            {sampleTrips.map((trip, index) => (
              <article 
                key={trip.id} 
                className="mobile-card"
                style={{
                  backgroundImage: `linear-gradient(to bottom, rgba(0, 0, 0, 0) 36%, rgba(0, 0, 0, 0.52) 66%, rgba(0, 0, 0, 0.94) 100%), url('${tripBackgrounds[index % tripBackgrounds.length]}')`
                }}
                onClick={() => navigate(`/trips/${trip.id}`)}
              >
                <div className="card-trip-title">{trip.title}</div>
                <div className="card-trip-subtitle">{trip.destinations.join(' → ')}</div>
              </article>
            ))}
          </div>
        </div>

        {!isDesktop && sheetState === 'expanded' && <div className="page-overlay" onClick={() => {
          if (promptTimeoutRef.current) {
            window.clearTimeout(promptTimeoutRef.current);
            promptTimeoutRef.current = undefined;
          }
          setSheetState('collapsed');
          setSheetTranslate(COLLAPSED_TRANSLATE);
        }} />}

        <section 
          className={`bottom-sheet ${visualSheetState} ${isDesktop ? 'desktop-floating' : ''} ${isDragging ? 'is-dragging' : ''}`}
          style={{ '--sheet-offset-y': `${sheetTranslate}px` } as CSSProperties}
          onPointerDown={(e) => {
            if (isDesktop) return;
            if (e.pointerType === 'mouse' && e.button !== 0) return;
            setIsDragging(true);
            pointerTravelRef.current = 0;
            startY.current = e.clientY;
            currentTranslate.current = sheetTranslate;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (isDesktop) return;
            if (!isDragging) return;
            const deltaY = e.clientY - startY.current;
            pointerTravelRef.current = Math.max(pointerTravelRef.current, Math.abs(deltaY));

            let newTranslate = currentTranslate.current + deltaY;
            if (sheetState === 'expanded') {
              newTranslate = Math.max(0, Math.min(140, newTranslate));
            } else {
              newTranslate = Math.max(-120, Math.min(0, newTranslate));
            }

            setSheetTranslate(newTranslate);
          }}
          onPointerUp={(e) => {
            if (isDesktop) return;
            if (!isDragging) return;
            setIsDragging(false);

            if (sheetState === 'expanded') {
              if (sheetTranslate > 70) {
                setSheetState('collapsed');
              }
              setSheetTranslate(0);
            } else {
              if (sheetTranslate < -50) {
                setSheetState('expanded');
              } else {
                setSheetState('collapsed');
              }
              setSheetTranslate(0);
            }

            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
          }}
          onPointerCancel={() => {
            if (isDesktop) return;
            if (!isDragging) return;
            setIsDragging(false);
            setSheetTranslate(0);
          }}
          onClick={() => {
            if (isDesktop) return;
            if (pointerTravelRef.current > 6) return;
            if (sheetState === 'collapsed') {
              setSheetState('expanded');
              setSheetTranslate(0);
            }
          }}
        >
          {!isDesktop && !isSheetExpanded && (
            <>
              {sheetState === 'prompted' ? (
                <p className="sheet-prompt-button prompted">Drag up to expand</p>
              ) : (
                <button
                  type="button"
                  className="handle-button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (sheetState !== 'collapsed') return;

                    if (promptTimeoutRef.current) {
                      window.clearTimeout(promptTimeoutRef.current);
                    }

                    setSheetState('prompted');
                    promptTimeoutRef.current = window.setTimeout(() => {
                      setSheetState('collapsed');
                      promptTimeoutRef.current = undefined;
                    }, 1800);
                  }}
                  aria-label="Show drag up prompt"
                >
                  <div className="handle" />
                </button>
              )}
            </>
          )}
          {isSheetExpanded && (
            <>
              <h2 className="sheet-title">Create your next journey</h2>
              <div className="upload-area">
                <div className="upload-icon">
                  <UploadSimple size={48} weight="thin" />
                </div>
                <p className="upload-title">
                  {uploadedFile ? uploadedFile.name : 'Drop your markdown file here'}
                </p>
                <p className="upload-subtitle">or click to browse</p>
                <input
                  type="file"
                  accept=".md,.markdown,text/markdown,text/plain"
                  className="file-input"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;
                    setUploadedFile(file);
                  }}
                />
              </div>

              <div className="divider">
                <span>or</span>
              </div>

              <button className="btn-ghost" type="button" onClick={handleDownloadTemplate}>
                Download Template (.md)
              </button>

              {uploadedFile && (
                <button className="btn-generate" onClick={() => navigate('/overview')}>
                  Generate Path <ArrowRight size={18} weight="bold" />
                </button>
              )}
            </>
          )}
        </section>
      </section>
    </main>
  );
}
