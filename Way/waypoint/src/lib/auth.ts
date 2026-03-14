import { supabase } from './supabase';
import type { User } from '@supabase/supabase-js';

export interface AuthUser {
  id: string;
  email: string;
  displayName?: string;
  role: 'admin' | 'user';
}

export async function signUp(email: string, password: string, invitationCode: string) {
  // Verify invitation code first
  const { data: codeData, error: codeError } = await supabase
    .from('invitation_codes')
    .select('*')
    .eq('code', invitationCode)
    .eq('is_active', true)
    .single();

  if (codeError || !codeData) {
    throw new Error('Invalid invitation code');
  }

  if (codeData.current_uses >= codeData.max_uses) {
    throw new Error('Invitation code has reached maximum uses');
  }

  if (codeData.expires_at && new Date(codeData.expires_at) < new Date()) {
    throw new Error('Invitation code has expired');
  }

  // Create auth user
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
  });

  if (authError) throw authError;
  if (!authData.user) throw new Error('Failed to create user');

  // Create user profile
  const { error: profileError } = await supabase
    .from('user_profiles')
    .insert({
      id: authData.user.id,
      email,
      invitation_code: invitationCode,
      role: 'user',
    });

  if (profileError) throw profileError;

  // Increment invitation code usage
  await supabase
    .from('invitation_codes')
    .update({ current_uses: codeData.current_uses + 1 })
    .eq('id', codeData.id);

  return authData;
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) return null;

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (!profile) return null;

  return {
    id: user.id,
    email: user.email!,
    displayName: profile.display_name,
    role: profile.role as 'admin' | 'user',
  };
}

export function onAuthStateChange(callback: (user: User | null) => void) {
  return supabase.auth.onAuthStateChange((_event, session) => {
    callback(session?.user ?? null);
  });
}
