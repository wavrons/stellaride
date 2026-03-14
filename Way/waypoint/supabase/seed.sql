-- Sample data for development and testing

-- Note: User accounts must be created through Supabase Auth
-- This seed file assumes test users have been created

-- Sample invitation codes
INSERT INTO invitation_codes (code, max_uses, current_uses, expires_at, is_active) VALUES
  ('WELCOME2026', 10, 0, '2026-12-31', TRUE),
  ('BETA_ACCESS', 5, 0, NULL, TRUE),
  ('FRIENDS_ONLY', 20, 0, '2026-06-30', TRUE);

-- Sample trips (requires actual user IDs from auth.users)
-- These would be inserted after users sign up
-- Example structure:
-- INSERT INTO trips (owner_id, title, destinations, start_date, end_date, travelers, visitor_pin) VALUES
--   ('user-uuid-here', 'Tokyo & Osaka Adventure', ARRAY['Tokyo', 'Osaka'], '2026-04-01', '2026-04-07', ARRAY['You', 'Alice', 'Bob'], '1234');
