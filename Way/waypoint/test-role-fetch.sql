-- Test if you can read your own profile
-- Run this in Supabase SQL Editor to verify RLS is working

SELECT * FROM user_profiles 
WHERE id = 'ed012881-e963-4153-8103-d105d6c9acdf';

-- This should return your profile with role = 'admin'
