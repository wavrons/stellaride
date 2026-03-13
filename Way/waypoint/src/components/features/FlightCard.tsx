import { Airplane } from '@phosphor-icons/react';
import type { CSSProperties } from 'react';
import { AirlineLogo } from '@/components/ui/AirlineLogo';
import { getAirlineColors } from '@/lib/airlineLogos';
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
  isTransfer?: boolean;
  layoverMinutes?: number;
}

export function FlightCard({ 
  airline, 
  airlineIcao, 
  flightNumber,
  departure,
  arrival,
  isTransfer,
  layoverMinutes
}: FlightCardProps) {
  const colors = getAirlineColors(airlineIcao);
  
  return (
    <div 
      className="flight-card"
      style={{
        '--airline-color': colors.primary
      } as CSSProperties}
    >
      <div className="flight-header">
        <AirlineLogo 
          icaoCode={airlineIcao} 
          airlineName={airline}
          size={32}
        />
        <div className="flight-info">
          <span className="airline-name">{airline}</span>
          <span className="flight-number">{flightNumber}</span>
        </div>
      </div>
      
      <div className="flight-route">
        <div className="airport-info">
          <span className="airport-code">{departure.airport}</span>
          <span className="city-name">{departure.city}</span>
          <span className="time">{departure.time}</span>
          {departure.terminal && <span className="terminal">Terminal {departure.terminal}</span>}
        </div>
        
        <div className="route-line" style={{ borderColor: colors.primary }}>
          <Airplane size={16} weight="fill" style={{ color: colors.primary }} />
        </div>
        
        <div className="airport-info">
          <span className="airport-code">{arrival.airport}</span>
          <span className="city-name">{arrival.city}</span>
          <span className="time">{arrival.time}</span>
          {arrival.terminal && <span className="terminal">Terminal {arrival.terminal}</span>}
        </div>
      </div>
      
      {isTransfer && layoverMinutes && (
        <div className="layover-badge">
          Layover: {Math.floor(layoverMinutes / 60)}h {layoverMinutes % 60}m
        </div>
      )}
    </div>
  );
}
