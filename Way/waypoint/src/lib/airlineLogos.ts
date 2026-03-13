// Airline Logo Utilities

interface AirlineColors {
  primary: string;
  secondary?: string;
}

// ICAO code mapping for common airlines
const AIRLINE_ICAO_MAP: Record<string, string> = {
  'EVA Air': 'EVA',
  'China Airlines': 'CAL',
  'Cathay Pacific': 'CPA',
  'Japan Airlines': 'JAL',
  'ANA': 'ANA',
  'All Nippon Airways': 'ANA',
  'Singapore Airlines': 'SIA',
  'Thai Airways': 'THA',
  'Korean Air': 'KAL',
  'Asiana': 'AAR',
  'United': 'UAL',
  'United Airlines': 'UAL',
  'Delta': 'DAL',
  'Delta Air Lines': 'DAL',
  'American': 'AAL',
  'American Airlines': 'AAL',
  'British Airways': 'BAW',
  'Lufthansa': 'DLH',
  'Air France': 'AFR',
  'Emirates': 'UAE',
  'Qatar Airways': 'QTR',
  'Etihad': 'ETD',
};

// Flight number prefix to ICAO mapping
const FLIGHT_PREFIX_MAP: Record<string, string> = {
  'BR': 'EVA',
  'CI': 'CAL',
  'CX': 'CPA',
  'JL': 'JAL',
  'NH': 'ANA',
  'SQ': 'SIA',
  'TG': 'THA',
  'KE': 'KAL',
  'OZ': 'AAR',
  'UA': 'UAL',
  'DL': 'DAL',
  'AA': 'AAL',
  'BA': 'BAW',
  'LH': 'DLH',
  'AF': 'AFR',
  'EK': 'UAE',
  'QR': 'QTR',
  'EY': 'ETD',
};

export function getAirlineICAO(airlineName: string): string | null {
  // Direct lookup
  if (AIRLINE_ICAO_MAP[airlineName]) {
    return AIRLINE_ICAO_MAP[airlineName];
  }
  
  // Try case-insensitive match
  const normalized = airlineName.toLowerCase();
  for (const [name, code] of Object.entries(AIRLINE_ICAO_MAP)) {
    if (name.toLowerCase() === normalized) {
      return code;
    }
  }
  
  return null;
}

export function extractICAOFromFlightNumber(flightNumber: string): string | null {
  const prefix = flightNumber.match(/^([A-Z]{2})/)?.[1];
  if (prefix && FLIGHT_PREFIX_MAP[prefix]) {
    return FLIGHT_PREFIX_MAP[prefix];
  }
  return null;
}

export function getAirlineLogoPath(icaoCode: string): string {
  return `/waypoint/airline-logos/flightaware/${icaoCode}.png`;
}

export function getAirlineColors(icaoCode: string): AirlineColors {
  const colorMap: Record<string, AirlineColors> = {
    'EVA': { primary: '#00A651' },      // EVA Air green
    'CAL': { primary: '#B8282E' },      // China Airlines red
    'CPA': { primary: '#00594C' },      // Cathay Pacific teal
    'JAL': { primary: '#DC000C' },      // Japan Airlines red
    'ANA': { primary: '#1A4B9C' },      // ANA blue
    'SIA': { primary: '#003087' },      // Singapore Airlines blue
    'THA': { primary: '#7B1FA2' },      // Thai Airways purple
    'KAL': { primary: '#009CDE' },      // Korean Air blue
    'AAR': { primary: '#E30613' },      // Asiana red
    'UAL': { primary: '#0A3055' },      // United blue
    'DAL': { primary: '#C8102E' },      // Delta red
    'AAL': { primary: '#0078D2' },      // American blue
    'BAW': { primary: '#075AAA' },      // British Airways blue
    'DLH': { primary: '#F9BA00' },      // Lufthansa yellow
    'AFR': { primary: '#002157' },      // Air France blue
    'UAE': { primary: '#D71921' },      // Emirates red
    'QTR': { primary: '#5C0A2E' },      // Qatar maroon
    'ETD': { primary: '#C4A661' },      // Etihad gold
  };
  
  return colorMap[icaoCode] || { primary: '#006AFF' };
}

export function hasAirlineLogo(_icaoCode: string): boolean {
  // Simple check - can be enhanced with actual file existence
  // For now, assume all 3-letter codes have logos
  return true;
}
