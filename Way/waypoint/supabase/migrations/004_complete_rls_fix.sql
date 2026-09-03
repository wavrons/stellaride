-- First, drop ALL existing policies on invitation_codes and user_profiles
DROP POLICY IF EXISTS "Admins can manage codes" ON invitation_codes;
DROP POLICY IF EXISTS "Anyone can read active invitation codes" ON invitation_codes;
DROP POLICY IF EXISTS "Allow updating invitation code usage" ON invitation_codes;
DROP POLICY IF EXISTS "Users can view own profile" ON user_profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON user_profiles;
DROP POLICY IF EXISTS "Users can insert own profile during signup" ON user_profiles;

-- Invitation codes policies
-- Allow ANYONE (including unauthenticated) to SELECT active codes for validation
CREATE POLICY "Public can read active codes" ON invitation_codes
  FOR SELECT TO anon, authenticated
  USING (is_active = TRUE);

-- Allow ANYONE (including unauthenticated) to UPDATE code usage during signup
CREATE POLICY "Public can update code usage" ON invitation_codes
  FOR UPDATE TO anon, authenticated
  USING (is_active = TRUE);

-- Allow admins to do everything with invitation codes
CREATE POLICY "Admins manage all codes" ON invitation_codes
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- User profiles policies
-- Allow users to SELECT their own profile
CREATE POLICY "Users read own profile" ON user_profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = id);

-- Allow users to UPDATE their own profile
CREATE POLICY "Users update own profile" ON user_profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id);

-- Allow authenticated users to INSERT their own profile (during signup)
CREATE POLICY "Users insert own profile" ON user_profiles
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id);
