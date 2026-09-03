import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { nanoid } from 'nanoid';

interface InvitationCode {
  id: string;
  code: string;
  created_by: string | null;
  max_uses: number;
  current_uses: number;
  expires_at: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export function useInvitationCodes() {
  const [codes, setCodes] = useState<InvitationCode[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchCodes = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('invitation_codes')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching invitation codes:', error);
    } else {
      setCodes(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchCodes();
  }, []);

  const createCode = async (maxUses: number = 1, expiresInDays?: number) => {
    const code = nanoid(10).toUpperCase();
    const expiresAt = expiresInDays
      ? new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000).toISOString()
      : null;

    const { data, error } = await supabase
      .from('invitation_codes')
      .insert({
        code,
        max_uses: maxUses,
        expires_at: expiresAt,
      })
      .select()
      .single();

    if (error) throw error;
    await fetchCodes();
    return data;
  };

  const deactivateCode = async (id: string) => {
    const { error } = await supabase
      .from('invitation_codes')
      .update({ is_active: false })
      .eq('id', id);

    if (error) throw error;
    await fetchCodes();
  };

  const deleteCode = async (id: string) => {
    const { error } = await supabase
      .from('invitation_codes')
      .delete()
      .eq('id', id);

    if (error) throw error;
    await fetchCodes();
  };

  return {
    codes,
    loading,
    createCode,
    deactivateCode,
    deleteCode,
    refresh: fetchCodes,
  };
}
