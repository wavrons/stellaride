-- Allow unauthenticated users to read active invitation codes for signup validation
CREATE POLICY "Anyone can read active invitation codes" ON invitation_codes
  FOR SELECT USING (is_active = TRUE);
