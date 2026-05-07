import { useNavigate, useParams } from 'react-router-dom';
import { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useTrips, useTodos } from '@/hooks';
import { ConfirmDialog, TodoSkeleton } from '@/components/ui';
import { buildTripDetailBackgroundImage } from '@/lib/visuals';
import type { TodoTask } from '@/types/trip';
import arrowLeftSvg from '@/icons/arrow-left-light.svg';
import dotsThreeSvg from '@/icons/dots-three-light.svg';
import plusCircleSvg from '@/icons/plus-circle-light.svg';
import './Todo.css';

interface TripData {
  id: string;
  title: string;
  destinations: string[];
  start_date: string;
  end_date: string;
  travelers: string[];
  cover_image_url?: string;
}

export default function Todo() {
  const navigate = useNavigate();
  const { tripId = '' } = useParams();
  const menuWrapRef = useRef<HTMLDivElement | null>(null);
  const [trip, setTrip] = useState<TripData | null>(null);
  const [pageLoading, setPageLoading] = useState(true);
  const { deleteTrip, archiveTrip, shareTrip } = useTrips();
  const { todos: tasks, loading: todosLoading, toggleTodo, createTodo } = useTodos(tripId);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showAddTodo, setShowAddTodo] = useState(false);
  const [newTodoTitle, setNewTodoTitle] = useState('');
  const [newTodoCategory, setNewTodoCategory] = useState('');

  useEffect(() => {
    const fetchTrip = async () => {
      setPageLoading(true);
      const { data } = await supabase
        .from('trips')
        .select('*')
        .eq('id', tripId)
        .single();
      if (data) setTrip(data as TripData);
      setPageLoading(false);
    };
    if (tripId) fetchTrip();
  }, [tripId]);

  useEffect(() => {
    if (!showMenu) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (menuWrapRef.current?.contains(target)) {
        return;
      }
      setShowMenu(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowMenu(false);
      }
    };

    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [showMenu]);

  const tasksByCategory = useMemo(() => {
    const grouped: Record<string, TodoTask[]> = {};
    tasks.forEach(task => {
      if (!grouped[task.category]) {
        grouped[task.category] = [];
      }
      grouped[task.category].push(task);
    });
    return grouped;
  }, [tasks]);

  const completedCount = tasks.filter(t => t.completed).length;
  const totalCount = tasks.length;
  const progressPercentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const loading = pageLoading || todosLoading;

  const handleToggleTask = async (taskId: string) => {
    await toggleTodo(taskId);
  };

  const handleAddTodo = async () => {
    if (!newTodoTitle.trim() || !newTodoCategory.trim()) return;
    await createTodo({ title: newTodoTitle, category: newTodoCategory, completed: false });
    setNewTodoTitle('');
    setNewTodoCategory('');
    setShowAddTodo(false);
  };

  const handleArchive = async () => {
    setShowMenu(false);
    if (!tripId) return;
    const success = await archiveTrip(tripId);
    if (success) navigate('/trips');
  };
  const handleDelete = async () => {
    setShowMenu(false);
    if (!tripId) return;
    const success = await deleteTrip(tripId);
    if (success) navigate('/trips');
  };
  const handleShare = async () => {
    setShowMenu(false);
    if (!tripId) return;
    const pin = await shareTrip(tripId);
    if (pin) {
      const url = `${window.location.origin}/visitor/${tripId}`;
      try { await navigator.clipboard.writeText(url); alert(`Share URL copied!\nVisitor PIN: ${pin}`); }
      catch { alert(`Share URL: ${url}\nVisitor PIN: ${pin}`); }
    }
  };

  if (loading) {
    return (
      <main className="todo-page">
        <div className="todo-bg" style={{ backgroundImage: buildTripDetailBackgroundImage() }} />
        <div className="todo-gradient" />
        <div className="todo-content"><TodoSkeleton /></div>
      </main>
    );
  }

  if (!trip) {
    return (
      <main className="todo-page">
        <div className="todo-bg" style={{ backgroundImage: buildTripDetailBackgroundImage() }} />
        <div className="todo-gradient" />
        <div className="todo-content">
          <p style={{ color: '#F5F5F7' }}>Trip not found.</p>
          <button className="todo-back-link" onClick={() => navigate('/trips')}>Back to Trips</button>
        </div>
      </main>
    );
  }

  return (
    <main className="todo-page">
      <div
        className="todo-bg"
        style={{
          backgroundImage: buildTripDetailBackgroundImage(trip.cover_image_url),
        }}
      />
      <div className="todo-gradient" />

      <div className="todo-content">
        {/* Fixed zone: header + title + tabs */}
        <div className="todo-fixed">
          <div className="todo-fixed-inner">
          <header className="todo-header">
            <button className="todo-back" onClick={() => navigate(`/trips/${tripId}`)} aria-label="Back">
              <img src={arrowLeftSvg} alt="" width={24} height={24} />
            </button>
            <div className="todo-header-right">
              <div className="todo-menu-wrap" ref={menuWrapRef}>
                <button className="todo-dots-btn" onClick={() => setShowMenu(!showMenu)} aria-label="More options">
                  <img src={dotsThreeSvg} alt="" width={35} height={35} />
                </button>
                {showMenu && (
                  <div className="todo-dropdown">
                    <button onClick={handleShare}>Share Trip</button>
                    <button onClick={handleArchive}>Archive</button>
                    <button className="todo-dropdown-danger" onClick={() => setShowDeleteConfirm(true)}>Delete</button>
                  </div>
                )}
              </div>
            </div>
          </header>

          <h1 className="todo-title">{trip.title}</h1>

          {/* Tab bar — To-Do active */}
          <div className="todo-tab-bar">
            <div className="todo-tab" onClick={() => navigate(`/trips/${trip.id}/overview`)}>Overview</div>
            <div className="todo-tab" onClick={() => navigate(`/trips/${trip.id}/itinerary`)}>Itinerary</div>
            <div className="todo-tab-active">To-Do</div>
          </div>
          </div>
        </div>

        {/* Scrollable content zone */}
        <div className="todo-scroll">
          {/* Progress bar */}
          <div className="todo-progress">
            <div className="todo-progress-header">
              <span className="todo-progress-label">Preparation</span>
              <span className="todo-progress-pct">{progressPercentage}%</span>
            </div>
            <div className="todo-progress-track">
              <div className="todo-progress-fill" style={{ width: `${progressPercentage}%` }} />
            </div>
          </div>

          {/* Task groups */}
          <div className="todo-groups">
            {Object.entries(tasksByCategory).map(([category, catTasks]) => (
              <div className="todo-group" key={category}>
                <div className="todo-group-title">{category}</div>
                {catTasks.map(task => (
                  <article
                    className={`todo-task ${task.completed ? 'completed' : ''}`}
                    key={task.id}
                    onClick={() => handleToggleTask(task.id)}
                  >
                    <div className="todo-checkbox">
                      {task.completed && (
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                          <path d="M2.5 7L5.5 10L11.5 4" stroke="#0F0F0F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </div>
                    <div className="todo-task-body">
                      <div className="todo-task-title">{task.title}</div>
                      {task.description && <div className="todo-task-desc">{task.description}</div>}
                    </div>
                  </article>
                ))}
                <button
                  type="button"
                  className="todo-add-task"
                  onClick={() => { setNewTodoCategory(category); setShowAddTodo(true); }}
                >
                  <img src={plusCircleSvg} alt="" width={16} height={16} />
                  Add new item
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom scroll edge */}
      <div className="todo-scroll-edge" />

      <ConfirmDialog
        isOpen={showDeleteConfirm}
        title="Delete Trip?"
        message="This action cannot be undone. All trip data including flights, itinerary, and todos will be permanently deleted."
        confirmText="Delete"
        cancelText="Cancel"
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteConfirm(false)}
      />

      {/* Add todo modal */}
      {showAddTodo && (
        <div className="todo-modal-overlay" onClick={() => setShowAddTodo(false)}>
          <div className="todo-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Add Todo Item</h3>
            <label>Category</label>
            <input
              type="text"
              value={newTodoCategory}
              onChange={(e) => setNewTodoCategory(e.target.value)}
              placeholder="e.g., Pre-Trip Essentials"
            />
            <label>Task</label>
            <input
              type="text"
              value={newTodoTitle}
              onChange={(e) => setNewTodoTitle(e.target.value)}
              placeholder="e.g., Book travel insurance"
              onKeyDown={(e) => { if (e.key === 'Enter') handleAddTodo(); }}
            />
            <div className="todo-modal-actions">
              <button className="todo-modal-cancel" onClick={() => setShowAddTodo(false)}>Cancel</button>
              <button
                className="todo-modal-confirm"
                onClick={handleAddTodo}
                disabled={!newTodoTitle.trim() || !newTodoCategory.trim()}
              >
                Add
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
