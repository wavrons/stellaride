import { useState, useEffect } from 'react';
import type { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

interface AuthState {
  user: User | null;
  session: Session | null;
  loading: boolean;
}

export function useAuth() {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    session: null,
    loading: true,
  });

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setAuthState({
        user: session?.user ?? null,
        session,
        loading: false,
      });
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthState({
        user: session?.user ?? null,
        session,
        loading: false,
      });
    });

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async (email: string, password: string, displayName: string, invitationCode: string) => {
    // Validate invitation code first
    const { data: codeData, error: codeError } = await supabase
      .from('way_invitation_codes')
      .select('*')
      .eq('code', invitationCode)
      .eq('is_active', true)
      .single();

    if (codeError || !codeData) {
      throw new Error('Invalid or expired invitation code');
    }

    if (codeData.expires_at && new Date(codeData.expires_at) < new Date()) {
      throw new Error('Invitation code has expired');
    }

    if (codeData.current_uses >= codeData.max_uses) {
      throw new Error('Invitation code has reached maximum uses');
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
      .from('way_user_profiles')
      .insert({
        id: authData.user.id,
        email,
        display_name: displayName,
        role: 'user',
        invitation_code: invitationCode,
      });

    if (profileError) throw profileError;

    // Increment invitation code usage
    await supabase
      .from('way_invitation_codes')
      .update({ current_uses: codeData.current_uses + 1 })
      .eq('id', codeData.id);

    return authData;
  };

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;
    return data;
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };

  return {
    user: authState.user,
    session: authState.session,
    loading: authState.loading,
    signUp,
    signIn,
    signOut,
  };
}
