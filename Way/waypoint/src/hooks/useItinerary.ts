import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';

interface ItineraryItem {
  id: string;
  trip_id: string;
  date: string;
  time: string;
  period: string;
  category: string;
  name: string;
  description: string;
  duration: string;
  image_url?: string;
}

export function useItinerary() {
  const [loading, setLoading] = useState(false);

  const createItem = useCallback(async (item: Omit<ItineraryItem, 'id'>) => {
    setLoading(true);
    const { data, error } = await supabase
      .from('itinerary_items')
      .insert([item])
      .select()
      .single();
    
    setLoading(false);
    return { data, error };
  }, []);

  const updateItem = useCallback(async (itemId: string, updates: Partial<ItineraryItem>) => {
    setLoading(true);
    const { data, error } = await supabase
      .from('itinerary_items')
      .update(updates)
      .eq('id', itemId)
      .select()
      .single();
    
    setLoading(false);
    return { data, error };
  }, []);

  const deleteItem = useCallback(async (itemId: string) => {
    setLoading(true);
    const { error } = await supabase
      .from('itinerary_items')
      .delete()
      .eq('id', itemId);
    
    setLoading(false);
    return { error };
  }, []);

  const uploadImage = useCallback(async (file: File, itemId: string) => {
    setLoading(true);
    
    // Upload to Supabase Storage
    const fileExt = file.name.split('.').pop();
    const fileName = `${itemId}-${Date.now()}.${fileExt}`;
    const filePath = `itinerary-images/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('trip-images')
      .upload(filePath, file);

    if (uploadError) {
      setLoading(false);
      return { error: uploadError };
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('trip-images')
      .getPublicUrl(filePath);

    // Update itinerary item with image URL
    const { error: updateError } = await supabase
      .from('itinerary_items')
      .update({ image_url: publicUrl })
      .eq('id', itemId);

    setLoading(false);
    return { data: publicUrl, error: updateError };
  }, []);

  return {
    loading,
    createItem,
    updateItem,
    deleteItem,
    uploadImage,
  };
}
