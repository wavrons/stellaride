import type { Accommodation, FlightLeg, ItineraryItem, TodoTask } from '@/types/trip';

export interface ParsedTrip {
  title: string;
  destinations: string[];
  startDate: string;
  endDate: string;
  travelers: string[];
  flights: FlightLeg[];
  itinerary: ItineraryItem[];
  todos: TodoTask[];
  // Parsed from the "### Accommodations" section. The parser does not populate
  // this yet, so it is always empty — see the dormant insert in useTrips.createTrip.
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
      currentCategory = line.substring(4).trim();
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
            trip.flights.push({
              id: `flight-${trip.flights.length + 1}`,
              airline,
              airline_icao_code: '', // Would need lookup table
              flight_number: flightNumber,
              departure_airport: departure,
              departure_city: departure,
              departure_time: departureTime,
              arrival_airport: arrival,
              arrival_city: arrival,
              arrival_time: arrivalTime,
              is_transfer: false,
            });
          }
        }
      }
    }

    // Parse Per Day Plan section
    if (currentSection === 'per day plan') {
      if (line.startsWith('### Day ')) {
        // Extract date from "### Day 1 (2026-04-01)"
        const dateMatch = line.match(/\((\d{4}-\d{2}-\d{2})\)/);
        if (dateMatch) {
          currentCategory = dateMatch[1];
        }
      }
      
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

  return trip;
}

export function generateMarkdownTemplate(): string {
  return `# Trip Title

## Overview
**Destination**: Tokyo, Osaka
**Dates**: 2026-04-01 to 2026-04-07
**Travelers**: You, Alice, Bob

## TODO
### Connectivity
- [ ] Purchase eSIM or local SIM card
- [ ] Download offline maps

### Gear
- [ ] Pack universal adapter
- [ ] Charge power bank

## Current Bookings
### Flights
**EVA Air BR189**
- Departure: HKG 08:00 → NRT 13:30
- Date: 2026-04-01

### Accommodations
**W Osaka**
- Check-in: 2026-04-03
- Check-out: 2026-04-07
- Nights: 4

## Per Day Plan
### Day 1 (2026-04-01)
**08:00** - Depart Hong Kong
**13:30** - Arrive Tokyo Narita
**15:00** - Check-in at hotel
**18:00** - Dinner at Shibuya

### Day 2 (2026-04-02)
**09:00** - Visit Senso-ji Temple
**12:00** - Lunch at Asakusa
**15:00** - Explore Akihabara

## Shared With
- alice@example.com (as Alice)
- bob@example.com (as Bob)
`;
}
