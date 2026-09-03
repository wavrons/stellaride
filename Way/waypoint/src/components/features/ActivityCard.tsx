import { useState, useRef, useEffect, useCallback, type CSSProperties, type TouchEvent } from 'react';
import clockSvg from '@/icons/clock-light.svg';
import pencilSvg from '@/icons/pencil-light.svg';
import trashSvg from '@/icons/trash-light.svg';
import './ActivityCard.css';

export type ActivityCategory =
  | 'activity'
  | 'transportation'
  | 'food'
  | 'accommodation'
  | 'others';

interface ActivityCardProps {
  time: string;
  category: ActivityCategory;
  title: string;
  description?: string;
  duration?: string;
  showTimeline?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
}

const CATEGORY_CONFIG: Record<ActivityCategory, { label: string; color: string }> = {
  activity:       { label: 'ACTIVITY',       color: '#0086FF' },
  transportation: { label: 'TRANSPORTATION', color: '#00CA48' },
  food:           { label: 'FOOD',           color: '#FFC900' },
  accommodation:  { label: 'ACCOMMODATION',  color: '#B47D58' },
  others:         { label: 'OTHERS',         color: '#DD11E8' },
};

export function ActivityCard({
  time,
  category,
  title,
  description,
  duration,
  showTimeline = true,
  onEdit,
  onDelete,
}: ActivityCardProps) {
  const config = CATEGORY_CONFIG[category] || CATEGORY_CONFIG.others;
  const [offsetX, setOffsetX] = useState(0);
  const startX = useRef(0);
  const swiping = useRef(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const closeSwipe = useCallback(() => setOffsetX(0), []);

  // Auto-slide back on outside tap or scroll
  useEffect(() => {
    if (offsetX === 0) return;
    const handleOutsideClick = (e: Event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        closeSwipe();
      }
    };
    window.addEventListener('click', handleOutsideClick, true);
    window.addEventListener('scroll', closeSwipe, true);
    return () => {
      window.removeEventListener('click', handleOutsideClick, true);
      window.removeEventListener('scroll', closeSwipe, true);
    };
  }, [offsetX, closeSwipe]);

  const handleTouchStart = (e: TouchEvent) => {
    startX.current = e.touches[0].clientX;
    swiping.current = true;
  };

  const handleTouchMove = (e: TouchEvent) => {
    if (!swiping.current) return;
    const dx = e.touches[0].clientX - startX.current;
    // Allow swipe left (open) and right (close)
    if (offsetX < 0 && dx > 0) {
      setOffsetX(Math.min(offsetX + dx, 0));
    } else if (dx < 0) {
      setOffsetX(Math.max(dx, -140));
    }
  };

  const handleTouchEnd = () => {
    swiping.current = false;
    setOffsetX(offsetX < -60 ? -124 : 0);
  };

  return (
    <div className="ac-wrapper" ref={wrapperRef}>
      {/* Swipe-to-reveal actions */}
      {(onEdit || onDelete) && offsetX < -10 && (
        <div className="ac-actions">
          {onEdit && (
            <button className="ac-action ac-action-edit" onClick={onEdit}>
              <div className="ac-action-circle">
                <img src={pencilSvg} alt="" width={24} height={24} />
              </div>
              <span>Edit</span>
            </button>
          )}
          {onDelete && (
            <button className="ac-action ac-action-delete" onClick={onDelete}>
              <div className="ac-action-circle">
                <img src={trashSvg} alt="" width={24} height={24} />
              </div>
              <span>Delete</span>
            </button>
          )}
        </div>
      )}

      <div
        className="ac-card"
        role="article"
        aria-label={`${config.label}: ${title}`}
        style={{
          '--ac-color': config.color,
          transform: `translateX(${offsetX}px)`,
        } as CSSProperties}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Timeline column: time + dot + dashed line */}
        {showTimeline && (
          <div className="ac-timeline">
            <span className="ac-time">{time}</span>
            <span className="ac-dot" />
            <span className="ac-line" />
          </div>
        )}

        {/* Content */}
        <div className="ac-body">
          <span className="ac-category">{config.label}</span>
          <h3 className="ac-title">{title}</h3>
          {description && <p className="ac-desc">{description}</p>}
        </div>

        {/* Duration badge */}
        {duration && (
          <div className="ac-duration">
            <img src={clockSvg} alt="" className="ac-clock" />
            <span>{duration}</span>
          </div>
        )}
      </div>
    </div>
  );
}
