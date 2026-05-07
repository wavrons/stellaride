import bathtubSvg from '@/icons/bathtub-light.svg';
import './HotelCard.css';

interface HotelCardProps {
  name: string;
  address: string;
  checkIn: string;
  checkOut: string;
  nights: number;
}

export function HotelCard({
  name,
  address,
  checkIn,
  checkOut,
  nights,
}: HotelCardProps) {
  return (
    <div
      className="hotel-card"
      role="article"
      aria-label={`${name}, ${nights} nights from ${checkIn} to ${checkOut}`}
    >
      {/* Left column */}
      <div className="hc-left">
        <div className="hc-header">
          <img src={bathtubSvg} alt="" className="hc-icon" />
          <span className="hc-label">HOTEL</span>
        </div>
        <h3 className="hc-name">{name}</h3>
        <p className="hc-address">{address}</p>
      </div>

      {/* Right column */}
      <div className="hc-right">
        <span className="hc-dates">{checkIn} ~ {checkOut}</span>
        <span className="hc-nights">{nights}</span>
        <span className="hc-nights-label">NIGHTS</span>
      </div>
    </div>
  );
}
