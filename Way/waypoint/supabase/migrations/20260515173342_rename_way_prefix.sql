-- Rename all waypoint tables to way_ prefix for co-use with lzynt on the same Supabase project.
-- Applied against live DB 2026-05-16. Live schema had accommodations table and no trip_shares.
-- RLS policies dropped first (cross-table refs in SQL text don't survive rename).

-- Drop all policies
DROP POLICY IF EXISTS "Users can delete accommodations for their trips" ON accommodations;
DROP POLICY IF EXISTS "Users can insert accommodations for their trips" ON accommodations;
DROP POLICY IF EXISTS "Users can update accommodations for their trips" ON accommodations;
DROP POLICY IF EXISTS "Users can view accommodations for their trips" ON accommodations;
DROP POLICY IF EXISTS "Trip owners can delete flights" ON flights;
DROP POLICY IF EXISTS "Trip owners can insert flights" ON flights;
DROP POLICY IF EXISTS "Trip owners can select flights" ON flights;
DROP POLICY IF EXISTS "Trip owners can update flights" ON flights;
DROP POLICY IF EXISTS "Users can manage flights for own trips" ON flights;
DROP POLICY IF EXISTS "Users can view flights for own trips" ON flights;
DROP POLICY IF EXISTS "Admins manage all codes" ON invitation_codes;
DROP POLICY IF EXISTS "Public can read active codes" ON invitation_codes;
DROP POLICY IF EXISTS "Public can update code usage" ON invitation_codes;
DROP POLICY IF EXISTS "Users can delete own comments" ON itinerary_comments;
DROP POLICY IF EXISTS "Users can update own comments" ON itinerary_comments;
DROP POLICY IF EXISTS "Trip owners can delete itinerary" ON itinerary_items;
DROP POLICY IF EXISTS "Trip owners can insert itinerary" ON itinerary_items;
DROP POLICY IF EXISTS "Trip owners can select itinerary" ON itinerary_items;
DROP POLICY IF EXISTS "Trip owners can update itinerary" ON itinerary_items;
DROP POLICY IF EXISTS "Users can manage itinerary for own trips" ON itinerary_items;
DROP POLICY IF EXISTS "Users can view itinerary for own trips" ON itinerary_items;
DROP POLICY IF EXISTS "Trip owners can delete todos" ON todos;
DROP POLICY IF EXISTS "Trip owners can insert todos" ON todos;
DROP POLICY IF EXISTS "Trip owners can select todos" ON todos;
DROP POLICY IF EXISTS "Trip owners can update todos" ON todos;
DROP POLICY IF EXISTS "Users can manage todos for own trips" ON todos;
DROP POLICY IF EXISTS "Users can view todos for own trips" ON todos;
DROP POLICY IF EXISTS "Owners can delete trips" ON trips;
DROP POLICY IF EXISTS "Owners can update trips" ON trips;
DROP POLICY IF EXISTS "Users can create trips" ON trips;
DROP POLICY IF EXISTS "Users can view own trips" ON trips;
DROP POLICY IF EXISTS "Users can read own profile" ON user_profiles;
DROP POLICY IF EXISTS "Users insert own profile" ON user_profiles;
DROP POLICY IF EXISTS "Users update own profile" ON user_profiles;

-- Rename tables
ALTER TABLE accommodations      RENAME TO way_accommodations;
ALTER TABLE flights              RENAME TO way_flights;
ALTER TABLE invitation_codes    RENAME TO way_invitation_codes;
ALTER TABLE itinerary_comments  RENAME TO way_itinerary_comments;
ALTER TABLE itinerary_items     RENAME TO way_itinerary_items;
ALTER TABLE todos               RENAME TO way_todos;
ALTER TABLE trips               RENAME TO way_trips;
ALTER TABLE user_profiles       RENAME TO way_user_profiles;
ALTER TABLE visitor_sessions    RENAME TO way_visitor_sessions;

-- Rename indexes
ALTER INDEX IF EXISTS idx_accommodations_trip RENAME TO idx_way_accommodations_trip;
ALTER INDEX IF EXISTS idx_flights_trip        RENAME TO idx_way_flights_trip;
ALTER INDEX IF EXISTS idx_comments_item       RENAME TO idx_way_comments_item;
ALTER INDEX IF EXISTS idx_itinerary_date      RENAME TO idx_way_itinerary_date;
ALTER INDEX IF EXISTS idx_itinerary_trip      RENAME TO idx_way_itinerary_trip;
ALTER INDEX IF EXISTS idx_todos_trip          RENAME TO idx_way_todos_trip;
ALTER INDEX IF EXISTS idx_trips_owner         RENAME TO idx_way_trips_owner;

-- Recreate policies with updated table references

-- way_user_profiles
CREATE POLICY "way_users_read_own_profile" ON way_user_profiles
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "way_users_insert_own_profile" ON way_user_profiles
  FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "way_users_update_own_profile" ON way_user_profiles
  FOR UPDATE USING (auth.uid() = id);

-- way_invitation_codes
CREATE POLICY "way_admins_manage_codes" ON way_invitation_codes
  FOR ALL USING (
    EXISTS (SELECT 1 FROM way_user_profiles WHERE way_user_profiles.id = auth.uid() AND way_user_profiles.role = 'admin')
  );
CREATE POLICY "way_public_read_active_codes" ON way_invitation_codes
  FOR SELECT USING (is_active = true);
CREATE POLICY "way_public_update_code_usage" ON way_invitation_codes
  FOR UPDATE USING (is_active = true);

-- way_trips
CREATE POLICY "way_owners_view_trips" ON way_trips
  FOR SELECT USING (owner_id = auth.uid());
CREATE POLICY "way_owners_create_trips" ON way_trips
  FOR INSERT WITH CHECK (owner_id = auth.uid());
CREATE POLICY "way_owners_update_trips" ON way_trips
  FOR UPDATE USING (owner_id = auth.uid());
CREATE POLICY "way_owners_delete_trips" ON way_trips
  FOR DELETE USING (owner_id = auth.uid());

-- way_accommodations
CREATE POLICY "way_owners_view_accommodations" ON way_accommodations
  FOR SELECT USING (EXISTS (SELECT 1 FROM way_trips WHERE way_trips.id = way_accommodations.trip_id AND way_trips.owner_id = auth.uid()));
CREATE POLICY "way_owners_insert_accommodations" ON way_accommodations
  FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM way_trips WHERE way_trips.id = way_accommodations.trip_id AND way_trips.owner_id = auth.uid()));
CREATE POLICY "way_owners_update_accommodations" ON way_accommodations
  FOR UPDATE USING (EXISTS (SELECT 1 FROM way_trips WHERE way_trips.id = way_accommodations.trip_id AND way_trips.owner_id = auth.uid()));
CREATE POLICY "way_owners_delete_accommodations" ON way_accommodations
  FOR DELETE USING (EXISTS (SELECT 1 FROM way_trips WHERE way_trips.id = way_accommodations.trip_id AND way_trips.owner_id = auth.uid()));

-- way_flights
CREATE POLICY "way_owners_view_flights" ON way_flights
  FOR SELECT USING (EXISTS (SELECT 1 FROM way_trips WHERE way_trips.id = way_flights.trip_id AND way_trips.owner_id = auth.uid()));
CREATE POLICY "way_owners_insert_flights" ON way_flights
  FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM way_trips WHERE way_trips.id = way_flights.trip_id AND way_trips.owner_id = auth.uid()));
CREATE POLICY "way_owners_update_flights" ON way_flights
  FOR UPDATE USING (EXISTS (SELECT 1 FROM way_trips WHERE way_trips.id = way_flights.trip_id AND way_trips.owner_id = auth.uid()));
CREATE POLICY "way_owners_delete_flights" ON way_flights
  FOR DELETE USING (EXISTS (SELECT 1 FROM way_trips WHERE way_trips.id = way_flights.trip_id AND way_trips.owner_id = auth.uid()));

-- way_itinerary_items
CREATE POLICY "way_owners_view_itinerary" ON way_itinerary_items
  FOR SELECT USING (EXISTS (SELECT 1 FROM way_trips WHERE way_trips.id = way_itinerary_items.trip_id AND way_trips.owner_id = auth.uid()));
CREATE POLICY "way_owners_insert_itinerary" ON way_itinerary_items
  FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM way_trips WHERE way_trips.id = way_itinerary_items.trip_id AND way_trips.owner_id = auth.uid()));
CREATE POLICY "way_owners_update_itinerary" ON way_itinerary_items
  FOR UPDATE USING (EXISTS (SELECT 1 FROM way_trips WHERE way_trips.id = way_itinerary_items.trip_id AND way_trips.owner_id = auth.uid()));
CREATE POLICY "way_owners_delete_itinerary" ON way_itinerary_items
  FOR DELETE USING (EXISTS (SELECT 1 FROM way_trips WHERE way_trips.id = way_itinerary_items.trip_id AND way_trips.owner_id = auth.uid()));

-- way_itinerary_comments
CREATE POLICY "way_users_update_own_comments" ON way_itinerary_comments
  FOR UPDATE USING (user_id = auth.uid());
CREATE POLICY "way_users_delete_own_comments" ON way_itinerary_comments
  FOR DELETE USING (user_id = auth.uid());

-- way_todos
CREATE POLICY "way_owners_view_todos" ON way_todos
  FOR SELECT USING (EXISTS (SELECT 1 FROM way_trips WHERE way_trips.id = way_todos.trip_id AND way_trips.owner_id = auth.uid()));
CREATE POLICY "way_owners_insert_todos" ON way_todos
  FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM way_trips WHERE way_trips.id = way_todos.trip_id AND way_trips.owner_id = auth.uid()));
CREATE POLICY "way_owners_update_todos" ON way_todos
  FOR UPDATE USING (EXISTS (SELECT 1 FROM way_trips WHERE way_trips.id = way_todos.trip_id AND way_trips.owner_id = auth.uid()));
CREATE POLICY "way_owners_delete_todos" ON way_todos
  FOR DELETE USING (EXISTS (SELECT 1 FROM way_trips WHERE way_trips.id = way_todos.trip_id AND way_trips.owner_id = auth.uid()));
