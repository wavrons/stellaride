import './DateTile.css';

type DateTileVariant = 'default' | 'selected' | 'display';

interface DateTileProps {
  day: number;
  weekday: string;
  month?: string;
  variant?: DateTileVariant;
  onClick?: () => void;
  className?: string;
}

export function DateTile({
  day,
  weekday,
  month,
  variant = 'default',
  onClick,
  className = '',
}: DateTileProps) {
  return (
    <button
      className={`date-tile date-tile-${variant} ${className}`}
      onClick={onClick}
      role="option"
      aria-selected={variant === 'selected'}
      aria-label={`${weekday} ${month ? month + ' ' : ''}${day}`}
    >
      <span className="date-tile-weekday">{weekday}</span>
      <span className="date-tile-day">{day}</span>
      {month && <span className="date-tile-month">{month}</span>}
    </button>
  );
}
