export interface FlightLeg {
  id: string;
  airline: string;
  airline_icao_code: string;
  flight_number: string;
  departure_airport: string;
  departure_city: string;
  departure_time: string;
  departure_terminal?: string;
  arrival_airport: string;
  arrival_city: string;
  arrival_time: string;
  arrival_terminal?: string;
  is_transfer: boolean;
  layover_duration_minutes?: number;
}

export interface ItineraryItem {
  id: string;
  date: string;
  time: string;
  period: 'AM' | 'PM';
  category: string;
  name: string;
  description: string;
  duration: string;
  imageUrl?: string;
}

export interface TodoTask {
  id: string;
  title: string;
  description?: string;
  completed: boolean;
  category: string;
}

export interface Accommodation {
  id: string;
  name: string;
  check_in: string;
  check_out: string;
  nights: number;
  address?: string;
  confirmation_code?: string;
}

export interface Trip {
  id: string;
  owner_id?: string;
  title: string;
  destinations: string[];
  // Supabase snake_case
  start_date?: string;
  end_date?: string;
  // Legacy camelCase
  startDate?: string;
  endDate?: string;
  travelers: string[];
  cover_image_url?: string;
  created_at?: string;
  updated_at?: string;
  flights?: FlightLeg[];
  itinerary_items?: ItineraryItem[];
  itinerary?: ItineraryItem[];
  todos?: TodoTask[];
  accommodations?: Accommodation[];
}
