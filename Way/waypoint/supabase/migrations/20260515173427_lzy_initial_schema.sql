-- lzynt tables — all prefixed lzy_ to share waypoint Supabase project.
-- Single-user app: all RLS policies are owner-only (auth.uid() = user_id).

-- User Profiles (lzynt-specific preferences, extends auth.users)
CREATE TABLE lzy_user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  sip_size_ml INT NOT NULL DEFAULT 100,
  quiet_hours_start TIME NOT NULL DEFAULT '22:00',
  quiet_hours_end TIME NOT NULL DEFAULT '07:00',
  onboarding_complete BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Location Profiles (geofence centers for context detection)
CREATE TABLE lzy_location_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  location_type TEXT NOT NULL CHECK (location_type IN ('home', 'fc', 'office')),
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  radius_meters INT NOT NULL DEFAULT 500,
  label TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, location_type)
);

-- Hydration Logs (one row per sip logged)
CREATE TABLE lzy_hydration_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  amount_ml INT NOT NULL,
  context TEXT CHECK (context IN ('home', 'fc', 'office', 'commute', 'unknown')),
  source TEXT CHECK (source IN ('app', 'widget', 'shortcut')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Hydration Goals (calculated each morning, stored for history)
CREATE TABLE lzy_hydration_goals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  date DATE NOT NULL,
  target_ml INT NOT NULL,
  steps_input INT,
  active_energy_kcal DOUBLE PRECISION,
  outdoor_temp_c DOUBLE PRECISION,
  outdoor_humidity_pct DOUBLE PRECISION,
  ambient_temp_c DOUBLE PRECISION,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, date)
);

-- Workout Sessions
CREATE TABLE lzy_workout_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  started_at TIMESTAMPTZ NOT NULL,
  ended_at TIMESTAMPTZ,
  duration_minutes INT,
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Exercises (within a session, ordered)
CREATE TABLE lzy_exercises (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL REFERENCES lzy_workout_sessions ON DELETE CASCADE,
  name TEXT NOT NULL,
  order_index INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Workout Sets (within an exercise, ordered)
CREATE TABLE lzy_workout_sets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  exercise_id UUID NOT NULL REFERENCES lzy_exercises ON DELETE CASCADE,
  reps INT,
  weight_kg DOUBLE PRECISION,
  order_index INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Coach Interactions (trigger → response log)
CREATE TABLE lzy_coach_interactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  trigger_type TEXT NOT NULL,
  trigger_context JSONB,
  response TEXT NOT NULL,
  dismissed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_lzy_location_user            ON lzy_location_profiles(user_id);
CREATE INDEX idx_lzy_hydration_logs_user      ON lzy_hydration_logs(user_id);
CREATE INDEX idx_lzy_hydration_logs_at        ON lzy_hydration_logs(logged_at);
CREATE INDEX idx_lzy_hydration_goals_user_date ON lzy_hydration_goals(user_id, date);
CREATE INDEX idx_lzy_workout_sessions_user    ON lzy_workout_sessions(user_id);
CREATE INDEX idx_lzy_workout_sessions_date    ON lzy_workout_sessions(started_at);
CREATE INDEX idx_lzy_exercises_session        ON lzy_exercises(session_id);
CREATE INDEX idx_lzy_workout_sets_exercise    ON lzy_workout_sets(exercise_id);
CREATE INDEX idx_lzy_coach_user               ON lzy_coach_interactions(user_id);

-- RLS
ALTER TABLE lzy_user_profiles       ENABLE ROW LEVEL SECURITY;
ALTER TABLE lzy_location_profiles   ENABLE ROW LEVEL SECURITY;
ALTER TABLE lzy_hydration_logs      ENABLE ROW LEVEL SECURITY;
ALTER TABLE lzy_hydration_goals     ENABLE ROW LEVEL SECURITY;
ALTER TABLE lzy_workout_sessions    ENABLE ROW LEVEL SECURITY;
ALTER TABLE lzy_exercises           ENABLE ROW LEVEL SECURITY;
ALTER TABLE lzy_workout_sets        ENABLE ROW LEVEL SECURITY;
ALTER TABLE lzy_coach_interactions  ENABLE ROW LEVEL SECURITY;

-- Single-user policies: owner can do everything
CREATE POLICY "lzy_owner_user_profiles" ON lzy_user_profiles
  FOR ALL USING (auth.uid() = id);

CREATE POLICY "lzy_owner_location_profiles" ON lzy_location_profiles
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "lzy_owner_hydration_logs" ON lzy_hydration_logs
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "lzy_owner_hydration_goals" ON lzy_hydration_goals
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "lzy_owner_workout_sessions" ON lzy_workout_sessions
  FOR ALL USING (auth.uid() = user_id);

-- Exercises/sets: check ownership via session
CREATE POLICY "lzy_owner_exercises" ON lzy_exercises
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM lzy_workout_sessions
      WHERE id = lzy_exercises.session_id AND user_id = auth.uid()
    )
  );

CREATE POLICY "lzy_owner_workout_sets" ON lzy_workout_sets
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM lzy_exercises e
      JOIN lzy_workout_sessions s ON s.id = e.session_id
      WHERE e.id = lzy_workout_sets.exercise_id AND s.user_id = auth.uid()
    )
  );

CREATE POLICY "lzy_owner_coach_interactions" ON lzy_coach_interactions
  FOR ALL USING (auth.uid() = user_id);

-- updated_at triggers (reuse update_updated_at() from migration 001)
CREATE TRIGGER update_lzy_user_profiles_updated_at
  BEFORE UPDATE ON lzy_user_profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_lzy_location_profiles_updated_at
  BEFORE UPDATE ON lzy_location_profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_lzy_workout_sessions_updated_at
  BEFORE UPDATE ON lzy_workout_sessions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
