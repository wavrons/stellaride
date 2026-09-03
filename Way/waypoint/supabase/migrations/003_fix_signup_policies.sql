-- Drop the existing admin-only policy
DROP POLICY IF EXISTS "Admins can manage codes" ON invitation_codes;

-- Allow anyone to read active invitation codes (for signup validation)
DROP POLICY IF EXISTS "Anyone can read active invitation codes" ON invitation_codes;
CREATE POLICY "Anyone can read active invitation codes" ON invitation_codes
  FOR SELECT USING (is_active = TRUE);

-- Allow admins to manage all invitation codes
CREATE POLICY "Admins can manage codes" ON invitation_codes
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Allow system to update invitation code usage during signup
-- This is needed because the signup happens before the user is fully authenticated
CREATE POLICY "Allow updating invitation code usage" ON invitation_codes
  FOR UPDATE USING (is_active = TRUE)
  WITH CHECK (is_active = TRUE);
