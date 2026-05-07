import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from './useAuth';
import type { TodoTask } from '@/types/trip';

export function useTodos(tripId?: string) {
  const { user } = useAuth();
  const [todos, setTodos] = useState<TodoTask[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tripId) {
      setTodos([]);
      setLoading(false);
      return;
    }

    fetchTodos();
  }, [tripId]);

  const fetchTodos = async () => {
    if (!tripId) return;

    setLoading(true);
    const { data, error } = await supabase
      .from('todos')
      .select('*')
      .eq('trip_id', tripId)
      .order('created_at', { ascending: true });

    if (!error && data) {
      setTodos(data as TodoTask[]);
    } else if (error) {
      console.error('Error fetching todos:', error);
    }
    setLoading(false);
  };

  const createTodo = async (todoData: Omit<TodoTask, 'id' | 'created_at' | 'updated_at'>) => {
    if (!user || !tripId) return null;

    const { data, error } = await supabase
      .from('todos')
      .insert({
        trip_id: tripId,
        ...todoData,
      })
      .select()
      .single();

    if (!error && data) {
      await fetchTodos();
      return data;
    }
    return null;
  };

  const updateTodo = async (todoId: string, updates: Partial<TodoTask>) => {
    const { error } = await supabase
      .from('todos')
      .update(updates)
      .eq('id', todoId);

    if (!error) {
      await fetchTodos();
      return true;
    }
    return false;
  };

  const toggleTodo = async (todoId: string) => {
    const todo = todos.find(t => t.id === todoId);
    if (!todo) return false;

    // Optimistic update
    setTodos(prev => prev.map(t => 
      t.id === todoId ? { ...t, completed: !t.completed } : t
    ));

    const { error } = await supabase
      .from('todos')
      .update({ completed: !todo.completed })
      .eq('id', todoId);

    if (error) {
      // Revert on error
      setTodos(prev => prev.map(t => 
        t.id === todoId ? { ...t, completed: todo.completed } : t
      ));
      return false;
    }
    return true;
  };

  const deleteTodo = async (todoId: string) => {
    const { error } = await supabase
      .from('todos')
      .delete()
      .eq('id', todoId);

    if (!error) {
      await fetchTodos();
      return true;
    }
    return false;
  };

  return {
    todos,
    loading,
    createTodo,
    updateTodo,
    toggleTodo,
    deleteTodo,
    refresh: fetchTodos,
  };
}
