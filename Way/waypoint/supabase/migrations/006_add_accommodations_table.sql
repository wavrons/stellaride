-- Add accommodations table
CREATE TABLE accommodations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  trip_id UUID REFERENCES trips ON DELETE CASCADE,
  name TEXT NOT NULL,
  check_in DATE NOT NULL,
  check_out DATE NOT NULL,
  nights INTEGER NOT NULL,
  address TEXT,
  confirmation_code TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for performance
CREATE INDEX idx_accommodations_trip ON accommodations(trip_id);

-- RLS Policies
ALTER TABLE accommodations ENABLE ROW LEVEL SECURITY;

-- Users can select accommodations for trips they own
CREATE POLICY "Users can view accommodations for their trips"
  ON accommodations FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM trips WHERE trips.id = accommodations.trip_id AND trips.owner_id = auth.uid()
    )
  );

-- Users can insert accommodations for trips they own
CREATE POLICY "Users can insert accommodations for their trips"
  ON accommodations FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM trips WHERE trips.id = accommodations.trip_id AND trips.owner_id = auth.uid()
    )
  );

-- Users can update accommodations for trips they own
CREATE POLICY "Users can update accommodations for their trips"
  ON accommodations FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM trips WHERE trips.id = accommodations.trip_id AND trips.owner_id = auth.uid()
    )
  );

-- Users can delete accommodations for trips they own
CREATE POLICY "Users can delete accommodations for their trips"
  ON accommodations FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM trips WHERE trips.id = accommodations.trip_id AND trips.owner_id = auth.uid()
    )
  );
