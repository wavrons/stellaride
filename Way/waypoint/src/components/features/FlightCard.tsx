import type { CSSProperties } from 'react';
import { AirlineLogo } from '@/components/ui/AirlineLogo';
import { getAirlineColors } from '@/lib/airlineLogos';
import airplaneSvg from '@/icons/airplane-light.svg';
import './FlightCard.css';

interface FlightCardProps {
  airline: string;
  airlineIcao: string;
  flightNumber: string;
  departure: {
    airport: string;
    city: string;
    time: string;
    terminal?: string;
  };
  arrival: {
    airport: string;
    city: string;
    time: string;
    terminal?: string;
  };
  confirmationCode?: string;
  isTransfer?: boolean;
  layoverMinutes?: number;
  date?: string;
}

export function FlightCard({ 
  airline, 
  airlineIcao, 
  flightNumber,
  departure,
  arrival,
  confirmationCode,
  isTransfer,
  layoverMinutes,
  date
}: FlightCardProps) {
  const colors = getAirlineColors(airlineIcao);
  const code = confirmationCode || `#${flightNumber.replace(/\s/g, '')}${departure.airport}`;
  const arriveByTime = departure.time.split(':').map((part, i) => i === 0 ? String(Math.max(0, parseInt(part) - 3)).padStart(2, '0') : part).join(':');

  return (
    <div 
      className="flight-card"
      role="article"
      aria-label={`${airline} flight ${flightNumber} from ${departure.city} to ${arrival.city}${date ? ` on ${date}` : ''}`}
      style={{ '--airline-color': colors.primary } as CSSProperties}
    >
      {/* Layer 1: Airline color — fills entire card */}
      <div className="fc-bg-airline" />
      {/* Layer 2: Glass overlay — covers top ~78% */}
      <div className="fc-bg-glass" />

      {/* Content */}
      <div className="fc-content">
        {/* Row 1: Header — logo, airline, flight#, confirmation code */}
        <div className="fc-header">
          <div className="fc-airline">
            <div className="fc-logo">
              <AirlineLogo 
                icaoCode={airlineIcao} 
                airlineName={airline}
                size={33}
              />
            </div>
            <div className="fc-airline-info">
              <span className="fc-airline-name">{airline}</span>
              <span className="fc-flight-number">{flightNumber}</span>
            </div>
          </div>
          <span className="fc-confirmation">{code}</span>
        </div>

        {/* Row 2: Route — HKG T3 ----✈---- T1 NRT */}
        <div className="fc-route">
          <div className="fc-endpoint fc-endpoint-left">
            <span className="fc-airport">{departure.airport}</span>
            <span className="fc-terminal">{departure.terminal ? `T${departure.terminal}` : ''}</span>
          </div>

          <div className="fc-route-line">
            <span className="fc-dash" />
            <img src={airplaneSvg} alt="" className="fc-plane" />
            <span className="fc-dash" />
          </div>

          <div className="fc-endpoint fc-endpoint-right">
            <span className="fc-terminal">{arrival.terminal ? `T${arrival.terminal}` : ''}</span>
            <span className="fc-airport">{arrival.airport}</span>
          </div>
        </div>

        {/* Row 3: Times */}
        <div className="fc-times">
          <span className="fc-time">{departure.time}</span>
          <span className="fc-time">{arrival.time}</span>
        </div>

        {/* Row 4: Banner — Arrive HKG by [05:00] */}
        <div className="fc-banner">
          <span className="fc-banner-text">Arrive {departure.airport} by</span>
          <span className="fc-banner-time">{arriveByTime}</span>
        </div>
      </div>

      {isTransfer && layoverMinutes && (
        <div className="fc-layover">
          Layover: {Math.floor(layoverMinutes / 60)}h {layoverMinutes % 60}m
        </div>
      )}
    </div>
  );
}
