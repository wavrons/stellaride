import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from './useAuth';

type UserRole = 'admin' | 'user' | null;

export function useUserRole() {
  const { user, loading: authLoading } = useAuth();
  const [role, setRole] = useState<UserRole>(null);
  const [roleLoading, setRoleLoading] = useState(true);
  const fetchedForUser = useRef<string | null>(null);

  useEffect(() => {
    if (authLoading) {
      return;
    }

    if (!user) {
      setRole(null);
      setRoleLoading(false);
      fetchedForUser.current = null;
      return;
    }

    if (fetchedForUser.current === user.id) {
      return;
    }

    setRoleLoading(true);
    fetchedForUser.current = user.id;

    const fetchRole = async () => {
      console.log('[useUserRole] Fetching role for user:', user.id);
      const { data, error } = await supabase
        .from('user_profiles')
        .select('role')
        .eq('id', user.id)
        .single();

      if (error) {
        console.error('[useUserRole] Error fetching user role:', error);
        setRole(null);
      } else {
        console.log('[useUserRole] Role fetched:', data?.role);
        setRole(data?.role as UserRole);
      }
      setRoleLoading(false);
    };

    fetchRole();
  }, [user, authLoading]);

  const loading = authLoading || roleLoading;
  return { role, loading, isAdmin: role === 'admin' };
}
