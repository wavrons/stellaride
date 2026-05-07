import type { FlightLeg, ItineraryItem, TodoTask, Accommodation } from '@/types/trip';
import { getAirlineICAO, extractICAOFromFlightNumber } from './airlineLogos';
import { getCityFromAirport } from './airportCities';

export interface ParsedTrip {
  title: string;
  destinations: string[];
  startDate: string;
  endDate: string;
  travelers: string[];
  flights: FlightLeg[];
  itinerary: ItineraryItem[];
  todos: TodoTask[];
  accommodations: Accommodation[];
}

export function parseMarkdown(markdown: string): ParsedTrip {
  const lines = markdown.split('\n');
  
  const trip: ParsedTrip = {
    title: '',
    destinations: [],
    startDate: '',
    endDate: '',
    travelers: [],
    flights: [],
    itinerary: [],
    todos: [],
    accommodations: [],
  };

  let currentSection = '';
  let currentCategory = '';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    // Parse title (first H1)
    if (line.startsWith('# ') && !trip.title) {
      trip.title = line.substring(2).trim();
      continue;
    }

    // Parse sections
    if (line.startsWith('## ')) {
      currentSection = line.substring(3).trim().toLowerCase();
      continue;
    }

    // Parse subsections (categories)
    if (line.startsWith('### ')) {
      const subsectionText = line.substring(4).trim();
      // In "per day plan" section, extract just the date from "Day 1 (2026-04-01)"
      if (currentSection === 'per day plan') {
        const dateMatch = subsectionText.match(/\((\d{4}-\d{2}-\d{2})\)/);
        currentCategory = dateMatch ? dateMatch[1] : subsectionText;
      } else {
        currentCategory = subsectionText;
      }
      continue;
    }

    // Parse Overview section
    if (currentSection === 'overview') {
      if (line.startsWith('**Destination**:') || line.startsWith('**Destinations**:')) {
        const destText = line.split(':')[1]?.trim() || '';
        trip.destinations = destText.split(',').map(d => d.trim()).filter(Boolean);
      }
      if (line.startsWith('**Dates**:')) {
        const datesText = line.split(':')[1]?.trim() || '';
        const dateMatch = datesText.match(/(\d{4}-\d{2}-\d{2})\s+to\s+(\d{4}-\d{2}-\d{2})/);
        if (dateMatch) {
          trip.startDate = dateMatch[1];
          trip.endDate = dateMatch[2];
        }
      }
      if (line.startsWith('**Travelers**:') || line.startsWith('**Travellers**:')) {
        const travelersText = line.split(':')[1]?.trim() || '';
        trip.travelers = travelersText.split(',').map(t => t.trim()).filter(Boolean);
      }
    }

    // Parse TODO section
    if (currentSection === 'todo') {
      if (line.startsWith('- [ ]') || line.startsWith('- [x]')) {
        const completed = line.startsWith('- [x]');
        const title = line.substring(5).trim();
        if (title && currentCategory) {
          trip.todos.push({
            id: `todo-${trip.todos.length + 1}`,
            title,
            completed,
            category: currentCategory,
          });
        }
      }
    }

    // Parse Flights section
    if (currentSection === 'current bookings' && currentCategory.toLowerCase().includes('flight')) {
      if (line.startsWith('**') && line.includes('**')) {
        // Flight number line: **EVA Air BR189**
        const flightMatch = line.match(/\*\*(.+?)\s+([A-Z0-9]+)\*\*/);
        if (flightMatch) {
          const airline = flightMatch[1].trim();
          const flightNumber = flightMatch[2].trim();
          
          // Look ahead for departure/arrival info
          let j = i + 1;
          let departure = '';
          let arrival = '';
          let departureTime = '';
          let arrivalTime = '';
          
          while (j < lines.length && lines[j].trim().startsWith('-')) {
            const detailLine = lines[j].trim();
            if (detailLine.includes('Departure:')) {
              const match = detailLine.match(/Departure:\s+([A-Z]{3})\s+(\d{2}:\d{2})\s+→\s+([A-Z]{3})\s+(\d{2}:\d{2})/);
              if (match) {
                departure = match[1];
                departureTime = match[2];
                arrival = match[3];
                arrivalTime = match[4];
              }
            }
            j++;
          }

          if (departure && arrival) {
            // Try to get ICAO code from airline name or flight number
            const icaoCode = getAirlineICAO(airline) || extractICAOFromFlightNumber(flightNumber) || '';
            
            trip.flights.push({
              id: `flight-${trip.flights.length + 1}`,
              airline,
              airline_icao_code: icaoCode,
              flight_number: flightNumber,
              departure_airport: departure,
              departure_city: getCityFromAirport(departure),
              departure_time: departureTime,
              arrival_airport: arrival,
              arrival_city: getCityFromAirport(arrival),
              arrival_time: arrivalTime,
              is_transfer: false,
            });
          }
        }
      }
    }

    // Parse Accommodations section
    if (currentSection === 'current bookings' && currentCategory.toLowerCase().includes('accommodation')) {
      if (line.startsWith('**') && line.includes('**')) {
        // Hotel name line: **Hotel Gracery Shinjuku**
        const hotelMatch = line.match(/\*\*(.+?)\*\*/);
        if (hotelMatch) {
          const name = hotelMatch[1].trim();
          
          // Look ahead for check-in, check-out, nights, address, confirmation
          let j = i + 1;
          let checkIn = '';
          let checkOut = '';
          let nights = 0;
          let address = '';
          let confirmationCode = '';
          
          while (j < lines.length && lines[j].trim().startsWith('-')) {
            const detailLine = lines[j].trim();
            if (detailLine.includes('Check-in:')) {
              const match = detailLine.match(/Check-in:\s+(\d{4}-\d{2}-\d{2})/);
              if (match) checkIn = match[1];
            }
            if (detailLine.includes('Check-out:')) {
              const match = detailLine.match(/Check-out:\s+(\d{4}-\d{2}-\d{2})/);
              if (match) checkOut = match[1];
            }
            if (detailLine.includes('Nights:')) {
              const match = detailLine.match(/Nights:\s+(\d+)/);
              if (match) nights = parseInt(match[1]);
            }
            if (detailLine.includes('Address:')) {
              address = detailLine.split('Address:')[1]?.trim() || '';
            }
            if (detailLine.includes('Confirmation:')) {
              confirmationCode = detailLine.split('Confirmation:')[1]?.trim() || '';
            }
            j++;
          }

          if (checkIn && checkOut) {
            trip.accommodations.push({
              id: `accommodation-${trip.accommodations.length + 1}`,
              name,
              check_in: checkIn,
              check_out: checkOut,
              nights,
              address,
              confirmation_code: confirmationCode,
            });
          }
        }
      }
    }

    // Parse Per Day Plan section
    if (currentSection === 'per day plan') {
      if (line.startsWith('**') && line.includes('**') && currentCategory) {
        // Parse time and activity: **08:00** - Depart Hong Kong
        const match = line.match(/\*\*(\d{2}:\d{2})\*\*\s+-\s+(.+)/);
        if (match) {
          const time = match[1];
          const name = match[2].trim();
          const hour = parseInt(time.split(':')[0]);
          const period = hour < 12 ? 'AM' : 'PM';
          
          // Look ahead for description
          let description = '';
          if (i + 1 < lines.length && !lines[i + 1].trim().startsWith('**')) {
            description = lines[i + 1].trim();
          }

          trip.itinerary.push({
            id: `itinerary-${trip.itinerary.length + 1}`,
            date: currentCategory,
            time,
            period,
            category: 'Activity',
            name,
            description,
            duration: '',
          });
        }
      }
    }
  }

  // Compute estimated durations from time gaps
  const groupedByDate: Record<string, typeof trip.itinerary> = {};
  trip.itinerary.forEach(item => {
    if (!groupedByDate[item.date]) groupedByDate[item.date] = [];
    groupedByDate[item.date].push(item);
  });
  
  for (const items of Object.values(groupedByDate)) {
    items.sort((a, b) => a.time.localeCompare(b.time));
    for (let j = 0; j < items.length; j++) {
      if (j < items.length - 1) {
        const [h1, m1] = items[j].time.split(':').map(Number);
        const [h2, m2] = items[j + 1].time.split(':').map(Number);
        const diffMins = (h2 * 60 + m2) - (h1 * 60 + m1);
        if (diffMins > 0 && diffMins <= 480) {
          const hours = Math.floor(diffMins / 60);
          const mins = diffMins % 60;
          items[j].duration = hours > 0 ? (mins > 0 ? `${hours}h ${mins}m` : `${hours}h`) : `${mins}m`;
        } else {
          items[j].duration = '1h';
        }
      } else {
        items[j].duration = '1h 30m';
      }
    }
  }

  return trip;
}

export interface ExportTripData {
  title: string;
  destinations: string[];
  start_date: string;
  end_date: string;
  travelers: string[];
  flights: {
    airline: string;
    flight_number: string;
    departure_airport: string;
    departure_time: string;
    departure_terminal?: string;
    arrival_airport: string;
    arrival_time: string;
    arrival_terminal?: string;
    is_transfer: boolean;
  }[];
  accommodations: {
    name: string;
    check_in: string;
    check_out: string;
    nights: number;
    address?: string;
    confirmation_code?: string;
  }[];
  itinerary: {
    date: string;
    time: string;
    name: string;
    description?: string;
  }[];
  todos: {
    text: string;
    completed: boolean;
    category?: string;
  }[];
}

export function exportTripToMarkdown(trip: ExportTripData): string {
  const lines: string[] = [];

  lines.push(`# ${trip.title}`);
  lines.push('');
  lines.push('## Overview');
  lines.push(`**Destination**: ${trip.destinations.join(', ')}`);
  lines.push(`**Dates**: ${trip.start_date} to ${trip.end_date}`);
  lines.push(`**Travelers**: ${trip.travelers.join(', ')}`);
  lines.push('');

  // Todos
  if (trip.todos.length > 0) {
    lines.push('## TODO');
    const categories = new Map<string, typeof trip.todos>();
    for (const todo of trip.todos) {
      const cat = todo.category || 'General';
      if (!categories.has(cat)) categories.set(cat, []);
      categories.get(cat)!.push(todo);
    }
    for (const [category, items] of categories) {
      lines.push(`### ${category}`);
      for (const item of items) {
        lines.push(`- [${item.completed ? 'x' : ' '}] ${item.text}`);
      }
      lines.push('');
    }
  }

  // Flights
  if (trip.flights.length > 0) {
    lines.push('## Current Bookings');
    lines.push('### Flights');
    for (const flight of trip.flights) {
      lines.push(`**${flight.airline} ${flight.flight_number}**`);
      lines.push(`- Departure: ${flight.departure_airport} ${flight.departure_time} → ${flight.arrival_airport} ${flight.arrival_time}`);
      if (flight.departure_terminal) {
        lines.push(`- Terminal: ${flight.departure_terminal}`);
      }
      lines.push('');
    }
  }

  // Accommodations
  if (trip.accommodations.length > 0) {
    if (trip.flights.length === 0) lines.push('## Current Bookings');
    lines.push('### Accommodations');
    for (const acc of trip.accommodations) {
      lines.push(`**${acc.name}**`);
      lines.push(`- Check-in: ${acc.check_in}`);
      lines.push(`- Check-out: ${acc.check_out}`);
      lines.push(`- Nights: ${acc.nights}`);
      if (acc.address) lines.push(`- Address: ${acc.address}`);
      if (acc.confirmation_code) lines.push(`- Confirmation: ${acc.confirmation_code}`);
      lines.push('');
    }
  }

  // Itinerary
  if (trip.itinerary.length > 0) {
    lines.push('## Per Day Plan');
    const byDate = new Map<string, typeof trip.itinerary>();
    for (const item of trip.itinerary) {
      if (!byDate.has(item.date)) byDate.set(item.date, []);
      byDate.get(item.date)!.push(item);
    }
    let dayNum = 1;
    for (const [date, items] of byDate) {
      lines.push(`### Day ${dayNum} (${date})`);
      for (const item of items) {
        lines.push(`**${item.time}** - ${item.name}`);
        if (item.description) lines.push(item.description);
        lines.push('');
      }
      dayNum++;
    }
  }

  return lines.join('\n');
}

export function generateMarkdownTemplate(): string {
  return `# Tokyo & Osaka Spring Adventure

## Overview
**Destination**: Tokyo, Osaka, Kyoto
**Dates**: 2026-04-01 to 2026-04-07
**Travelers**: Seven Lin, Alice Chen, Bob Smith

## TODO
### Pre-Trip Essentials
- [ ] Apply for Japan visa (if required)
- [ ] Book travel insurance
- [ ] Notify bank of travel dates
- [ ] Set up international roaming or eSIM

### Connectivity
- [ ] Purchase Japan eSIM or pocket WiFi
- [ ] Download offline maps (Google Maps, Maps.me)
- [ ] Download translation app (Google Translate offline)
- [ ] Save emergency contacts

### Gear & Packing
- [ ] Pack universal adapter (Type A/B for Japan)
- [ ] Charge power bank (10,000+ mAh)
- [ ] Prepare comfortable walking shoes
- [ ] Pack light jacket (spring weather)
- [ ] Bring reusable water bottle
- [ ] Pack umbrella (spring rain)

### Documents
- [ ] Print hotel confirmations
- [ ] Download flight boarding passes
- [ ] Save passport copy to cloud
- [ ] Prepare JR Pass exchange order

### Money
- [ ] Exchange currency to Japanese Yen
- [ ] Notify credit card company
- [ ] Prepare cash for cash-only establishments
- [ ] Research IC card (Suica/Pasmo) purchase

## Current Bookings
### Flights
**EVA Air BR189**
- Departure: HKG 08:00 → NRT 13:30
- Date: 2026-04-01
- Terminal: 1
- Confirmation: ABC123

**Japan Airlines JL502**
- Departure: KIX 18:00 → HKG 21:30
- Date: 2026-04-07
- Terminal: 1
- Confirmation: XYZ789

### Accommodations
**Hotel Gracery Shinjuku**
- Check-in: 2026-04-01
- Check-out: 2026-04-03
- Nights: 2
- Address: 1-19-1 Kabukicho, Shinjuku-ku, Tokyo
- Confirmation: HTL001

**W Osaka**
- Check-in: 2026-04-03
- Check-out: 2026-04-07
- Nights: 4
- Address: 4-1-3 Minami-Semba, Chuo-ku, Osaka
- Confirmation: HTL002

### Transportation
**JR Pass (7-Day)**
- Activation Date: 2026-04-01
- Valid Until: 2026-04-07
- Exchange Order: JRP123456

## Per Day Plan
### Day 1 (2026-04-01)
**08:00** - Depart Hong Kong International Airport
Flight BR189 to Tokyo Narita

**13:30** - Arrive Tokyo Narita Airport (NRT)
Clear customs and immigration

**15:00** - Take Narita Express to Shinjuku
Activate JR Pass at airport station

**16:30** - Check-in at Hotel Gracery Shinjuku
Drop off luggage and freshen up

**18:00** - Dinner at Omoide Yokocho
Explore the nostalgic alleyways with yakitori stalls

**20:00** - Evening stroll in Kabukicho
Experience Tokyo's vibrant nightlife district

### Day 2 (2026-04-02)
**08:00** - Breakfast at hotel

**09:00** - Visit Senso-ji Temple in Asakusa
Tokyo's oldest and most famous temple

**11:00** - Explore Nakamise Shopping Street
Traditional snacks and souvenirs

**12:30** - Lunch at Asakusa
Try tempura or soba noodles

**14:00** - Visit Tokyo Skytree
Observation deck for city views

**16:30** - Explore Akihabara
Electronics and anime district

**18:30** - Dinner in Akihabara
Themed cafe or izakaya experience

**20:30** - Return to hotel

### Day 3 (2026-04-03)
**08:00** - Check out from Hotel Gracery

**09:00** - Take Shinkansen to Osaka
2.5 hour journey on Tokaido Shinkansen

**11:30** - Arrive at Shin-Osaka Station

**12:00** - Lunch at Kuromon Ichiba Market
Fresh seafood and street food

**14:00** - Check-in at W Osaka
Modern luxury hotel in Minami-Semba

**15:30** - Visit Osaka Castle
Historic landmark with museum

**18:00** - Dinner at Dotonbori
Famous street food area - takoyaki, okonomiyaki

**20:00** - Evening walk along Dotonbori River
Neon lights and entertainment district

### Day 4 (2026-04-04)
**08:30** - Breakfast at hotel

**09:30** - Day trip to Kyoto via JR
30-minute train ride

**10:30** - Visit Fushimi Inari Shrine
Thousands of red torii gates

**13:00** - Lunch in Gion District
Traditional kaiseki or bento

**14:30** - Explore Kiyomizu-dera Temple
UNESCO World Heritage site

**16:30** - Walk through Higashiyama District
Traditional streets and shops

**18:00** - Return to Osaka

**19:00** - Dinner at Shinsekai
Local kushikatsu (deep-fried skewers)

### Day 5 (2026-04-05)
**09:00** - Breakfast at hotel

**10:00** - Visit Osaka Aquarium Kaiyukan
One of the world's largest aquariums

**13:00** - Lunch at Tempozan Harbor Village

**14:30** - Shopping at Shinsaibashi
Covered shopping arcade

**17:00** - Visit Umeda Sky Building
Floating Garden Observatory at sunset

**19:00** - Dinner at Umeda
Explore underground shopping streets

**21:00** - Return to hotel

### Day 6 (2026-04-06)
**09:00** - Breakfast at hotel

**10:00** - Day trip to Nara via JR
45-minute train ride

**11:00** - Visit Nara Park
Feed the friendly deer

**12:00** - Visit Todai-ji Temple
Giant Buddha statue

**13:30** - Lunch in Nara

**15:00** - Explore Kasuga Taisha Shrine
Thousands of stone lanterns

**17:00** - Return to Osaka

**18:30** - Farewell dinner at Namba
Last night celebration

**21:00** - Pack and prepare for departure

### Day 7 (2026-04-07)
**08:00** - Breakfast and check out from W Osaka

**10:00** - Take train to Kansai International Airport
Allow 2 hours for check-in

**12:00** - Airport shopping and lunch
Last-minute souvenirs

**15:00** - Check-in for flight JL502

**18:00** - Depart Osaka Kansai Airport

**21:30** - Arrive Hong Kong International Airport
End of trip

## Shared With
- alice@example.com (as Alice Chen)
- bob@example.com (as Bob Smith)

## Notes
- Cherry blossom season: Peak bloom expected late March to early April
- Weather: Average 10-18°C, bring layers
- Cash is still widely used in Japan - ATMs at 7-Eleven accept foreign cards
- Restaurants may close between lunch and dinner (14:00-17:00)
- Last train times vary by line - check before late nights
- Tattoos may restrict entry to some onsens and public baths
`;
}
