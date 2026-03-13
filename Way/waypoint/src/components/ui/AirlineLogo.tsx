import { useState } from 'react';
import { Airplane } from '@phosphor-icons/react';
import { getAirlineLogoPath, hasAirlineLogo } from '@/lib/airlineLogos';
import './AirlineLogo.css';

interface AirlineLogoProps {
  icaoCode: string;
  airlineName: string;
  size?: number;
  className?: string;
}

export function AirlineLogo({ 
  icaoCode, 
  airlineName, 
  size = 32,
  className = '' 
}: AirlineLogoProps) {
  const [imageError, setImageError] = useState(false);
  const logoPath = getAirlineLogoPath(icaoCode);
  
  if (imageError || !hasAirlineLogo(icaoCode)) {
    return (
      <div 
        className={`airline-logo-fallback ${className}`}
        style={{ 
          width: size, 
          height: size,
        }}
        title={airlineName}
      >
        <Airplane size={size * 0.6} weight="fill" />
      </div>
    );
  }
  
  return (
    <img
      src={logoPath}
      alt={`${airlineName} logo`}
      className={`airline-logo ${className}`}
      style={{
        width: size,
        height: size,
      }}
      onError={() => setImageError(true)}
      title={airlineName}
    />
  );
}
