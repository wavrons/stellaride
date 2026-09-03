import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from './useAuth';
import { parseMarkdown } from '@/lib/markdownParser';
import type { Trip } from '@/types/trip';

export function useTrips() {
  const { user } = useAuth();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setTrips([]);
      setLoading(false);
      return;
    }

    fetchTrips();
    // Depend on the id, not the user object: useAuth builds a new user object on
    // every auth event (including token refresh), and depending on the object
    // identity refired this effect on each one — a refetch storm against a table
    // that 404s.
  }, [user?.id]);

  const fetchTrips = async () => {
    if (!user) return;

    setLoading(true);
    const { data, error } = await supabase
      .from('trips')
      .select(`
        *,
        flights(*),
        itinerary_items(*),
        todos(*)
      `)
      .eq('owner_id', user.id)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setTrips(data as Trip[]);
    } else if (error) {
      console.error('Error fetching trips:', error);
    }
    setLoading(false);
  };

  const createTrip = async (tripData: Omit<Trip, 'id' | 'owner_id' | 'created_at' | 'updated_at'>) => {
    if (!user) return null;

    const { data, error } = await supabase
      .from('trips')
      .insert({
        ...tripData,
        owner_id: user.id,
      })
      .select()
      .single();

    if (!error && data) {
      await fetchTrips();
      return data;
    }
    return null;
  };

  const updateTrip = async (tripId: string, updates: Partial<Trip>) => {
    const { error } = await supabase
      .from('trips')
      .update(updates)
      .eq('id', tripId);

    if (!error) {
      await fetchTrips();
    }
  };

  const deleteTrip = async (tripId: string) => {
    const { error } = await supabase
      .from('trips')
      .delete()
      .eq('id', tripId);

    if (!error) {
      await fetchTrips();
    }
    return !error;
  };

  const archiveTrip = async (tripId: string) => {
    const { error } = await supabase
      .from('trips')
      .update({ archived: true })
      .eq('id', tripId);

    if (!error) {
      await fetchTrips();
    }
    return !error;
  };

  const shareTrip = async (tripId: string) => {
    // Generate a visitor PIN if it doesn't exist
    const { data: trip } = await supabase
      .from('trips')
      .select('visitor_pin')
      .eq('id', tripId)
      .single();

    if (!trip?.visitor_pin) {
      // Generate a 4-digit PIN
      const pin = Math.floor(1000 + Math.random() * 9000).toString();
      await supabase
        .from('trips')
        .update({ visitor_pin: pin })
        .eq('id', tripId);
      
      return pin;
    }
    
    return trip.visitor_pin;
  };

  const createTripFromMarkdown = async (markdownContent: string) => {
    if (!user) return null;

    const parsed = parseMarkdown(markdownContent);

    // Create the trip
    const { data: trip, error: tripError } = await supabase
      .from('trips')
      .insert({
        owner_id: user.id,
        title: parsed.title || 'Untitled Trip',
        destinations: parsed.destinations,
        start_date: parsed.startDate,
        end_date: parsed.endDate,
        travelers: parsed.travelers,
      })
      .select()
      .single();

    if (tripError || !trip) {
      console.error('Error creating trip:', tripError);
      return null;
    }

    // Create flights
    if (parsed.flights.length > 0) {
      const flightsData = parsed.flights.map(flight => ({
        trip_id: trip.id,
        airline: flight.airline,
        airline_icao_code: flight.airline_icao_code || '',
        flight_number: flight.flight_number,
        departure_airport: flight.departure_airport,
        departure_city: flight.departure_city,
        departure_time: flight.departure_time,
        arrival_airport: flight.arrival_airport,
        arrival_city: flight.arrival_city,
        arrival_time: flight.arrival_time,
        is_transfer: flight.is_transfer,
      }));

      await supabase.from('flights').insert(flightsData);
    }

    // Create itinerary items in batches to avoid timeout
    if (parsed.itinerary.length > 0) {
      const itineraryData = parsed.itinerary.map(item => ({
        trip_id: trip.id,
        date: item.date,
        time: item.time,
        period: item.period,
        category: item.category,
        name: item.name,
        description: item.description,
        duration: item.duration || '1h',
      }));

      // Insert in batches of 10 to avoid timeout
      const batchSize = 10;
      for (let i = 0; i < itineraryData.length; i += batchSize) {
        const batch = itineraryData.slice(i, i + batchSize);
        const { error: itineraryError } = await supabase.from('itinerary_items').insert(batch);
        if (itineraryError) {
          console.error(`Error inserting itinerary batch ${i / batchSize + 1}:`, itineraryError);
        }
      }
    }

    // Create todos
    if (parsed.todos.length > 0) {
      const todosData = parsed.todos.map(todo => ({
        trip_id: trip.id,
        title: todo.title,
        description: todo.description || '',
        category: todo.category,
        completed: todo.completed,
      }));

      const { error: todosError } = await supabase.from('todos').insert(todosData);
      if (todosError) {
        console.error('Error inserting todos:', todosError);
      }
    }

    // Create accommodations
    if (parsed.accommodations.length > 0) {
      const accommodationsData = parsed.accommodations.map(acc => ({
        trip_id: trip.id,
        name: acc.name,
        check_in: acc.check_in,
        check_out: acc.check_out,
        nights: acc.nights,
        address: acc.address || null,
        confirmation_code: acc.confirmation_code || null,
      }));

      const { error: accommodationsError } = await supabase.from('accommodations').insert(accommodationsData);
      if (accommodationsError) {
        console.error('Error inserting accommodations:', accommodationsError);
      }
    }

    await fetchTrips();
    return trip;
  };

  return {
    trips,
    loading,
    createTrip,
    createTripFromMarkdown,
    updateTrip,
    deleteTrip,
    archiveTrip,
    shareTrip,
    refresh: fetchTrips,
  };
}
