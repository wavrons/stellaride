import { ArrowLeft, Check, DotsThree, Plus } from '@phosphor-icons/react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMemo, useState } from 'react';
import { getTripById } from '@/data/sampleTrips';
import { Footer, IconButton } from '@/components/ui';
import type { TodoTask } from '@/types/trip';
import './Todo.css';

export default function Todo() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const tripId = searchParams.get('tripId') || 'trip-tokyo-osaka';
  const trip = getTripById(tripId);
  const [tasks, setTasks] = useState<TodoTask[]>(trip?.todos || []);

  if (!trip) {
    return (
      <main className="todo-page">
        <p>Trip not found.</p>
      </main>
    );
  }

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

  const toggleTask = (taskId: string) => {
    setTasks(prev => prev.map(task => 
      task.id === taskId ? { ...task, completed: !task.completed } : task
    ));
  };

  return (
    <main className="todo-page">
      <header className="header-section">
        <div className="nav-bar">
          <IconButton variant="ghost" onClick={() => navigate('/trips')} ariaLabel="Go back to trips">
            <ArrowLeft size={20} />
          </IconButton>
          <IconButton variant="ghost" ariaLabel="More options">
            <DotsThree size={18} weight="bold" />
          </IconButton>
        </div>
        <h1 className="trip-title">{trip.title}.</h1>
        <div className="tabs-container">
          <button className="tab" onClick={() => navigate(`/trips/${tripId}`)}>Overview</button>
          <button className="tab" onClick={() => navigate(`/daily/${tripId}`)}>Itinerary</button>
          <button className="tab active">To-Do</button>
        </div>
      </header>

      <section className="content-section">
        <div className="progress-container">
          <div className="progress-header">
            <div className="progress-text">Preparation</div>
            <div className="progress-percentage">{progressPercentage}%</div>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progressPercentage}%` }} />
          </div>
        </div>

        <div className="task-groups-grid">
          {Object.entries(tasksByCategory).map(([category, tasks]) => (
            <div className="task-group" key={category}>
              <div className="group-title">{category}</div>
              {tasks.map(task => (
                <article 
                  className={`task-item ${task.completed ? 'completed' : ''}`} 
                  key={task.id}
                  onClick={() => toggleTask(task.id)}
                >
                  <div className="checkbox">
                    {task.completed && <Check size={14} weight="bold" />}
                  </div>
                  <div className="task-content">
                    <div className="task-title">{task.title}</div>
                    {task.description && <div className="task-desc">{task.description}</div>}
                  </div>
                </article>
              ))}
              <button 
                type="button" 
                className="add-task-btn"
                onClick={() => alert('Add new todo functionality - coming soon!')}
              >
                <Plus size={18} weight="bold" />
                Add new item
              </button>
            </div>
          ))}
        </div>
      </section>
      <Footer />
    </main>
  );
}
