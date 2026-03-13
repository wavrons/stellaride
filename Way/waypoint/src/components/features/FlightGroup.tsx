import React from 'react';
import { FlightCard } from './FlightCard';
import './FlightGroup.css';

interface FlightLeg {
  id: string;
  airline: string;
  airline_icao_code: string;
  flight_number: string;
  departure_airport: string;
  departure_city: string;
  departure_time: string;
  arrival_airport: string;
  arrival_city: string;
  arrival_time: string;
  is_transfer: boolean;
  layover_duration_minutes?: number;
}

interface FlightGroupProps {
  flights: FlightLeg[];
}

export function FlightGroup({ flights }: FlightGroupProps) {
  return (
    <div className="flight-group">
      {flights.map((flight, index) => (
        <React.Fragment key={flight.id}>
          <FlightCard
            airline={flight.airline}
            airlineIcao={flight.airline_icao_code}
            flightNumber={flight.flight_number}
            departure={{
              airport: flight.departure_airport,
              city: flight.departure_city,
              time: flight.departure_time
            }}
            arrival={{
              airport: flight.arrival_airport,
              city: flight.arrival_city,
              time: flight.arrival_time
            }}
            isTransfer={flight.is_transfer}
            layoverMinutes={flight.layover_duration_minutes}
          />
          
          {index < flights.length - 1 && (
            <div className="transfer-connector">
              <div className="connector-line" />
              <div className="transfer-label">
                Transfer at {flight.arrival_airport}
              </div>
            </div>
          )}
        </React.Fragment>
      ))}
    </div>
  );
}
