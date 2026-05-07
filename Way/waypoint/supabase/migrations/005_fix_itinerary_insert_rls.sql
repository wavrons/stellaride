-- Fix RLS policies for itinerary_items INSERT
-- The existing "FOR ALL USING" policy doesn't cover INSERT properly.
-- PostgreSQL RLS requires WITH CHECK for INSERT operations.

-- Drop the existing all-encompassing policy
DROP POLICY IF EXISTS "Trip owners can manage itinerary" ON itinerary_items;

-- Recreate separate policies for each operation
CREATE POLICY "Trip owners can select itinerary" ON itinerary_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM trips
      WHERE id = itinerary_items.trip_id AND owner_id = auth.uid()
    )
  );

CREATE POLICY "Trip owners can insert itinerary" ON itinerary_items
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM trips
      WHERE id = itinerary_items.trip_id AND owner_id = auth.uid()
    )
  );

CREATE POLICY "Trip owners can update itinerary" ON itinerary_items
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM trips
      WHERE id = itinerary_items.trip_id AND owner_id = auth.uid()
    )
  );

CREATE POLICY "Trip owners can delete itinerary" ON itinerary_items
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM trips
      WHERE id = itinerary_items.trip_id AND owner_id = auth.uid()
    )
  );

-- Same fix for todos
DROP POLICY IF EXISTS "Trip owners can manage todos" ON todos;

CREATE POLICY "Trip owners can select todos" ON todos
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM trips
      WHERE id = todos.trip_id AND owner_id = auth.uid()
    )
  );

CREATE POLICY "Trip owners can insert todos" ON todos
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM trips
      WHERE id = todos.trip_id AND owner_id = auth.uid()
    )
  );

CREATE POLICY "Trip owners can update todos" ON todos
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM trips
      WHERE id = todos.trip_id AND owner_id = auth.uid()
    )
  );

CREATE POLICY "Trip owners can delete todos" ON todos
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM trips
      WHERE id = todos.trip_id AND owner_id = auth.uid()
    )
  );

-- Same fix for flights
DROP POLICY IF EXISTS "Trip owners can manage flights" ON flights;

CREATE POLICY "Trip owners can select flights" ON flights
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM trips
      WHERE id = flights.trip_id AND owner_id = auth.uid()
    )
  );

CREATE POLICY "Trip owners can insert flights" ON flights
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM trips
      WHERE id = flights.trip_id AND owner_id = auth.uid()
    )
  );

CREATE POLICY "Trip owners can update flights" ON flights
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM trips
      WHERE id = flights.trip_id AND owner_id = auth.uid()
    )
  );

CREATE POLICY "Trip owners can delete flights" ON flights
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM trips
      WHERE id = flights.trip_id AND owner_id = auth.uid()
    )
  );
