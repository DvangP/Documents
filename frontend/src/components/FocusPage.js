import React, { useEffect, useMemo, useState } from 'react';
import '../styles/FocusPage.css';
import { AlarmClock, Briefcase, CheckSquare, Play, RotateCcw, Square } from 'lucide-react';
import { todosService } from '../services/todosService';
import { projectsService } from '../services/projectsService';

const TIMER_PRESETS = [25, 50, 90];

function formatTime(totalSeconds) {
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}

function formatDate(value) {
  if (!value) return 'No due date';
  return new Date(value).toLocaleDateString();
}

function isToday(value) {
  if (!value) return false;
  const date = new Date(value);
  const now = new Date();
  return date.getFullYear() === now.getFullYear()
    && date.getMonth() === now.getMonth()
    && date.getDate() === now.getDate();
}

export default function FocusPage({ onOpenProjectInWorkspace }) {
  const [todos, setTodos] = useState([]);
  const [projects, setProjects] = useState([]);
  const [mitsLoading, setMitsLoading] = useState(true);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [mitsError, setMitsError] = useState('');
  const [projectsError, setProjectsError] = useState('');
  const [updatingMitId, setUpdatingMitId] = useState(null);
  const [selectedMinutes, setSelectedMinutes] = useState(TIMER_PRESETS[1]);
  const [secondsRemaining, setSecondsRemaining] = useState(TIMER_PRESETS[1] * 60);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    const fetchTodos = async () => {
      try {
        const data = await todosService.getAll();
        setTodos(data);
        setMitsError('');
      } catch (error) {
        setMitsError('Failed to load todo list');
      } finally {
        setMitsLoading(false);
      }
    };

    const fetchProjects = async () => {
      try {
        const data = await projectsService.getAll();
        setProjects(data);
        setProjectsError('');
      } catch (error) {
        setProjectsError('Failed to load projects');
      } finally {
        setProjectsLoading(false);
      }
    };

    fetchTodos();
    fetchProjects();
  }, []);

  useEffect(() => {
    if (!isRunning) {
      return undefined;
    }

    const interval = window.setInterval(() => {
      setSecondsRemaining((current) => {
        if (current <= 1) {
          window.clearInterval(interval);
          setIsRunning(false);
          return 0;
        }
        return current - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [isRunning]);

  const mitTodos = useMemo(() => {
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    const isCompleted = (todo) => Boolean(todo.completed);
    return [...todos].sort((a, b) => {
      if (isCompleted(a) !== isCompleted(b)) {
        return isCompleted(a) ? 1 : -1;
      }

      const aPriority = priorityOrder[a.priority] ?? 3;
      const bPriority = priorityOrder[b.priority] ?? 3;
      if (aPriority !== bPriority) {
        return aPriority - bPriority;
      }

      if (a.due_date && b.due_date) {
        return new Date(a.due_date) - new Date(b.due_date);
      }
      if (a.due_date) return -1;
      if (b.due_date) return 1;

      return new Date(b.created_at) - new Date(a.created_at);
    });
  }, [todos]);

  const completedMits = useMemo(
    () => mitTodos.filter((todo) => Boolean(todo.completed)).length,
    [mitTodos]
  );

  const topPriorityProjects = useMemo(() => {
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    return [...projects]
      .filter((project) => project.status !== 'Completed')
      .sort((a, b) => {
        if (a.is_overdue !== b.is_overdue) {
          return a.is_overdue ? -1 : 1;
        }

        const aPriority = priorityOrder[a.priority] ?? 3;
        const bPriority = priorityOrder[b.priority] ?? 3;
        if (aPriority !== bPriority) {
          return aPriority - bPriority;
        }

        if (a.due_date && b.due_date) {
          return new Date(a.due_date) - new Date(b.due_date);
        }
        if (a.due_date) return -1;
        if (b.due_date) return 1;

        return new Date(b.updated_at) - new Date(a.updated_at);
      })
      .slice(0, 3);
  }, [projects]);

  const todaysNextActions = useMemo(
    () => projects
      .filter((project) => project.status !== 'Completed' && project.key_next_action && (isToday(project.due_date) || project.priority === 'high'))
      .slice(0, 5),
    [projects]
  );

  const overdueProjects = useMemo(
    () => projects.filter((project) => project.is_overdue).slice(0, 5),
    [projects]
  );

  const handleMitToggle = async (todo) => {
    const nextCompleted = !Boolean(todo.completed);
    setUpdatingMitId(todo.id);
    try {
      await todosService.update(todo.id, { completed: nextCompleted });
      setTodos((current) => current.map((item) => (
        item.id === todo.id ? { ...item, completed: nextCompleted ? 1 : 0 } : item
      )));
    } catch (error) {
      setMitsError('Failed to update todo');
    } finally {
      setUpdatingMitId(null);
    }
  };

  const handlePresetChange = (minutes) => {
    setSelectedMinutes(minutes);
    setSecondsRemaining(minutes * 60);
    setIsRunning(false);
  };

  const handleTimerReset = () => {
    setIsRunning(false);
    setSecondsRemaining(selectedMinutes * 60);
  };

  return (
    <main className="focus-page">
      <section className="focus-hero">
        <div className="focus-hero-copy">
          <span className="focus-eyebrow">Focus</span>
          <h2>Keep today small enough to finish.</h2>
          <p>
            This page is built to stop project sprawl, make the next move obvious,
            and protect deep work before research spirals take over.
          </p>
        </div>
        <div className="focus-stats">
          <div className="focus-stat-card">
            <span className="focus-stat-label">MITs done</span>
            <strong>{completedMits}/{mitTodos.length}</strong>
          </div>
          <div className="focus-stat-card">
            <span className="focus-stat-label">Overdue projects</span>
            <strong>{projects.filter((project) => project.is_overdue).length}</strong>
          </div>
          <div className="focus-stat-card">
            <span className="focus-stat-label">Active projects</span>
            <strong>{projects.filter((project) => project.status !== 'Completed').length}</strong>
          </div>
        </div>
      </section>

      <section className="focus-layout">
        <div className="focus-column focus-column-main">
          <article className="focus-card">
            <div className="focus-card-header">
              <div>
                <span className="focus-card-kicker">Execution</span>
                <h3>Most Important Tasks</h3>
              </div>
              <CheckSquare size={18} />
            </div>
            <div className="mit-list">
              {mitsLoading ? (
                <p className="mit-empty">Loading todo list...</p>
              ) : mitTodos.length === 0 ? (
                <p className="mit-empty">No todos found. Add todos in the Workspace tab to populate MITs.</p>
              ) : (
                mitTodos.map((todo, index) => (
                  <label key={todo.id} className={`mit-item ${Boolean(todo.completed) ? 'done' : ''}`}>
                    <input
                      type="checkbox"
                      checked={Boolean(todo.completed)}
                      disabled={updatingMitId === todo.id}
                      onChange={() => handleMitToggle(todo)}
                    />
                    <span className="mit-rank">0{index + 1}</span>
                    <span className="mit-text">{todo.title}</span>
                  </label>
                ))
              )}
              {mitsError && <p className="mit-error">{mitsError}</p>}
            </div>
          </article>

          <article className="focus-card">
            <div className="focus-card-header">
              <div>
                <span className="focus-card-kicker">Projects</span>
                <h3>Project Tracker</h3>
              </div>
              <Briefcase size={18} />
            </div>
            {projectsLoading ? (
              <p className="mit-empty">Loading projects...</p>
            ) : (
              <>
                <div className="project-list">
                  {topPriorityProjects.map((project) => (
                    <button
                      key={project.id}
                      type="button"
                      className="project-item project-item-button"
                      onClick={() => onOpenProjectInWorkspace?.(project.id)}
                    >
                      <div className="project-top">
                        <strong>{project.name}</strong>
                        <span className={`project-status project-priority-${project.priority}`}>{project.priority}</span>
                      </div>
                      <p>{project.key_next_action || 'No next action set'}</p>
                      <div className="project-meta">
                        <span>Due {formatDate(project.due_date)}</span>
                        <strong>{project.progress}%</strong>
                      </div>
                      <div className="progress-track">
                        <div className="progress-fill" style={{ width: `${project.progress}%` }} />
                      </div>
                    </button>
                  ))}
                  {!topPriorityProjects.length && <p className="mit-empty">No active projects yet.</p>}
                </div>

                <div className="focus-project-section">
                  <h4>Today&apos;s next actions</h4>
                  {todaysNextActions.length ? (
                    <ul className="focus-mini-list">
                      {todaysNextActions.map((project) => (
                        <li key={project.id}>
                          <button type="button" onClick={() => onOpenProjectInWorkspace?.(project.id)}>
                            <strong>{project.name}:</strong> {project.key_next_action}
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mit-empty">No high-priority actions due today.</p>
                  )}
                </div>

                <div className="focus-project-section">
                  <h4>Overdue deadlines</h4>
                  {overdueProjects.length ? (
                    <ul className="focus-mini-list overdue">
                      {overdueProjects.map((project) => (
                        <li key={project.id}>
                          <button type="button" onClick={() => onOpenProjectInWorkspace?.(project.id)}>
                            <strong>{project.name}</strong> overdue since {formatDate(project.due_date)}
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mit-empty">No overdue project deadlines.</p>
                  )}
                </div>
              </>
            )}
            {projectsError && <p className="mit-error">{projectsError}</p>}
          </article>

          <article className="focus-card">
            <div className="focus-card-header">
              <div>
                <span className="focus-card-kicker">Deep Work</span>
                <h3>Deep Work Timer</h3>
              </div>
              <AlarmClock size={18} />
            </div>
            <div className="timer-presets">
              {TIMER_PRESETS.map((minutes) => (
                <button
                  key={minutes}
                  className={`timer-preset ${selectedMinutes === minutes ? 'active' : ''}`}
                  type="button"
                  onClick={() => handlePresetChange(minutes)}
                >
                  {minutes} min
                </button>
              ))}
            </div>
            <div className="timer-display">{formatTime(secondsRemaining)}</div>
            <p className="timer-hint">
              Work until the timer ends, then take a 5 to 15 minute break before starting the next session.
            </p>
            <div className="timer-actions">
              <button
                className="timer-btn timer-btn-primary"
                type="button"
                onClick={() => setIsRunning(true)}
                disabled={isRunning || secondsRemaining === 0}
              >
                <Play size={16} />
                Start
              </button>
              <button
                className="timer-btn"
                type="button"
                onClick={() => setIsRunning(false)}
                disabled={!isRunning}
              >
                <Square size={16} />
                Pause
              </button>
              <button
                className="timer-btn"
                type="button"
                onClick={handleTimerReset}
              >
                <RotateCcw size={16} />
                Reset
              </button>
            </div>
          </article>
        </div>
      </section>
    </main>
  );
}
