-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- User Profiles (extends Supabase Auth)
CREATE TABLE user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  email TEXT NOT NULL,
  display_name TEXT,
  role TEXT NOT NULL DEFAULT 'user', -- 'admin', 'user'
  invitation_code TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Invitation Codes
CREATE TABLE invitation_codes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code TEXT UNIQUE NOT NULL,
  created_by UUID REFERENCES auth.users,
  max_uses INT DEFAULT 1,
  current_uses INT DEFAULT 0,
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Trips
CREATE TABLE trips (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id UUID REFERENCES auth.users ON DELETE CASCADE,
  title TEXT NOT NULL,
  destinations TEXT[] NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  travelers TEXT[] NOT NULL,
  visitor_pin TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Trip Shares (for assigning travelers to registered users)
CREATE TABLE trip_shares (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  trip_id UUID REFERENCES trips ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE,
  traveler_name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(trip_id, user_id)
);

-- Visitor Sessions (PIN-based access)
CREATE TABLE visitor_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  trip_id UUID REFERENCES trips ON DELETE CASCADE,
  pin TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Flights
CREATE TABLE flights (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  trip_id UUID REFERENCES trips ON DELETE CASCADE,
  airline TEXT NOT NULL,
  airline_icao_code TEXT NOT NULL,
  flight_number TEXT NOT NULL,
  departure_airport TEXT NOT NULL,
  departure_city TEXT NOT NULL,
  departure_time TEXT NOT NULL,
  departure_terminal TEXT,
  arrival_airport TEXT NOT NULL,
  arrival_city TEXT NOT NULL,
  arrival_time TEXT NOT NULL,
  arrival_terminal TEXT,
  is_transfer BOOLEAN DEFAULT FALSE,
  layover_duration_minutes INT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Itinerary Items
CREATE TABLE itinerary_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  trip_id UUID REFERENCES trips ON DELETE CASCADE,
  date DATE NOT NULL,
  time TEXT NOT NULL,
  period TEXT NOT NULL CHECK (period IN ('AM', 'PM')),
  category TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  duration TEXT,
  image_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Itinerary Comments
CREATE TABLE itinerary_comments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  itinerary_item_id UUID REFERENCES itinerary_items ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Todos
CREATE TABLE todos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  trip_id UUID REFERENCES trips ON DELETE CASCADE,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_trips_owner ON trips(owner_id);
CREATE INDEX idx_trip_shares_trip ON trip_shares(trip_id);
CREATE INDEX idx_trip_shares_user ON trip_shares(user_id);
CREATE INDEX idx_flights_trip ON flights(trip_id);
CREATE INDEX idx_itinerary_trip ON itinerary_items(trip_id);
CREATE INDEX idx_itinerary_date ON itinerary_items(date);
CREATE INDEX idx_comments_item ON itinerary_comments(itinerary_item_id);
CREATE INDEX idx_todos_trip ON todos(trip_id);

-- Row Level Security (RLS)
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE invitation_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE trip_shares ENABLE ROW LEVEL SECURITY;
ALTER TABLE visitor_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE flights ENABLE ROW LEVEL SECURITY;
ALTER TABLE itinerary_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE itinerary_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE todos ENABLE ROW LEVEL SECURITY;

-- RLS Policies for user_profiles
CREATE POLICY "Users can view own profile" ON user_profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON user_profiles
  FOR UPDATE USING (auth.uid() = id);

-- RLS Policies for invitation_codes (admin only)
CREATE POLICY "Admins can manage codes" ON invitation_codes
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- RLS Policies for trips
CREATE POLICY "Users can view own trips" ON trips
  FOR SELECT USING (
    owner_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM trip_shares
      WHERE trip_id = trips.id AND user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create trips" ON trips
  FOR INSERT WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Owners can update trips" ON trips
  FOR UPDATE USING (owner_id = auth.uid());

CREATE POLICY "Owners can delete trips" ON trips
  FOR DELETE USING (owner_id = auth.uid());

-- RLS Policies for trip_shares
CREATE POLICY "Users can view shares for accessible trips" ON trip_shares
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM trips
      WHERE id = trip_shares.trip_id AND (
        owner_id = auth.uid() OR
        EXISTS (
          SELECT 1 FROM trip_shares ts
          WHERE ts.trip_id = trips.id AND ts.user_id = auth.uid()
        )
      )
    )
  );

CREATE POLICY "Trip owners can manage shares" ON trip_shares
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM trips
      WHERE id = trip_shares.trip_id AND owner_id = auth.uid()
    )
  );

-- RLS Policies for flights, itinerary_items, todos (same pattern)
CREATE POLICY "Users can view trip data" ON flights
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM trips
      WHERE id = flights.trip_id AND (
        owner_id = auth.uid() OR
        EXISTS (
          SELECT 1 FROM trip_shares
          WHERE trip_id = trips.id AND user_id = auth.uid()
        )
      )
    )
  );

CREATE POLICY "Trip owners can manage flights" ON flights
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM trips
      WHERE id = flights.trip_id AND owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can view itinerary" ON itinerary_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM trips
      WHERE id = itinerary_items.trip_id AND (
        owner_id = auth.uid() OR
        EXISTS (
          SELECT 1 FROM trip_shares
          WHERE trip_id = trips.id AND user_id = auth.uid()
        )
      )
    )
  );

CREATE POLICY "Trip owners can manage itinerary" ON itinerary_items
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM trips
      WHERE id = itinerary_items.trip_id AND owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can view comments" ON itinerary_comments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM itinerary_items ii
      JOIN trips t ON t.id = ii.trip_id
      WHERE ii.id = itinerary_comments.itinerary_item_id AND (
        t.owner_id = auth.uid() OR
        EXISTS (
          SELECT 1 FROM trip_shares
          WHERE trip_id = t.id AND user_id = auth.uid()
        )
      )
    )
  );

CREATE POLICY "Users can create comments" ON itinerary_comments
  FOR INSERT WITH CHECK (
    user_id = auth.uid() AND
    EXISTS (
      SELECT 1 FROM itinerary_items ii
      JOIN trips t ON t.id = ii.trip_id
      WHERE ii.id = itinerary_comments.itinerary_item_id AND (
        t.owner_id = auth.uid() OR
        EXISTS (
          SELECT 1 FROM trip_shares
          WHERE trip_id = t.id AND user_id = auth.uid()
        )
      )
    )
  );

CREATE POLICY "Users can update own comments" ON itinerary_comments
  FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Users can delete own comments" ON itinerary_comments
  FOR DELETE USING (user_id = auth.uid());

CREATE POLICY "Users can view todos" ON todos
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM trips
      WHERE id = todos.trip_id AND (
        owner_id = auth.uid() OR
        EXISTS (
          SELECT 1 FROM trip_shares
          WHERE trip_id = trips.id AND user_id = auth.uid()
        )
      )
    )
  );

CREATE POLICY "Trip owners can manage todos" ON todos
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM trips
      WHERE id = todos.trip_id AND owner_id = auth.uid()
    )
  );

-- Functions
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers
CREATE TRIGGER update_user_profiles_updated_at
  BEFORE UPDATE ON user_profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_invitation_codes_updated_at
  BEFORE UPDATE ON invitation_codes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_trips_updated_at
  BEFORE UPDATE ON trips
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_itinerary_items_updated_at
  BEFORE UPDATE ON itinerary_items
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_itinerary_comments_updated_at
  BEFORE UPDATE ON itinerary_comments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_todos_updated_at
  BEFORE UPDATE ON todos
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
