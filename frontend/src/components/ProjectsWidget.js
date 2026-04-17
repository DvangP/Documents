import React, { useEffect, useMemo, useState } from 'react';
import { projectsService } from '../services/projectsService';
import '../styles/Widget.css';
import '../styles/ProjectsWidget.css';
import { CalendarDays, Filter, FolderOpen, LayoutGrid, List, Plus } from 'lucide-react';

const VIEW_OPTIONS = [
  { id: 'table', label: 'Table', icon: List },
  { id: 'board', label: 'Board', icon: LayoutGrid },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'high', label: 'High Priority', icon: Filter },
  { id: 'archive', label: 'Archive', icon: FolderOpen },
];

const STATUS_COLUMNS = ['Planning', 'Active', 'Waiting', 'Completed'];
const CATEGORY_OPTIONS = ['All', 'Personal', 'Work', 'Finance', 'Learning', 'Health'];
const PRIORITY_OPTIONS = ['high', 'medium', 'low'];
const STATUS_OPTIONS = ['Planning', 'Active', 'Waiting', 'Completed'];

function formatDate(value) {
  if (!value) return 'No date';
  return new Date(value).toLocaleDateString();
}

function isDueToday(dueDate) {
  if (!dueDate) return false;
  const due = new Date(dueDate);
  const now = new Date();
  return due.getFullYear() === now.getFullYear()
    && due.getMonth() === now.getMonth()
    && due.getDate() === now.getDate();
}

export default function ProjectsWidget({ selectedProjectId, onProjectOpened }) {
  const [projects, setProjects] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState('table');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [selectedId, setSelectedId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [newProject, setNewProject] = useState({
    name: '',
    priority: 'medium',
    status: 'Planning',
    due_date: '',
    owner: '',
    progress: 0,
    key_next_action: '',
    notes: '',
    category: 'Personal',
  });

  const fetchProjects = async () => {
    try {
      const [projectData, weeklySummary] = await Promise.all([
        projectsService.getAll(),
        projectsService.getWeeklySummary(),
      ]);
      setProjects(projectData);
      setSummary(weeklySummary);
      setError('');
    } catch (fetchError) {
      setError('Failed to fetch projects');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  useEffect(() => {
    if (!selectedProjectId) return;
    setSelectedId(selectedProjectId);
  }, [selectedProjectId]);

  const filteredProjects = useMemo(() => {
    let data = [...projects];
    if (categoryFilter !== 'All') {
      data = data.filter((project) => project.category === categoryFilter);
    }

    if (viewMode === 'high') {
      data = data.filter((project) => project.priority === 'high' && project.status !== 'Completed');
    }
    if (viewMode === 'archive') {
      data = data.filter((project) => project.status === 'Completed');
    }
    if (viewMode !== 'archive' && viewMode !== 'high') {
      data = data.filter((project) => project.status !== 'Completed');
    }

    return data;
  }, [projects, categoryFilter, viewMode]);

  const selectedProject = useMemo(
    () => projects.find((project) => project.id === selectedId) || null,
    [projects, selectedId]
  );

  const projectsByStatus = useMemo(() => STATUS_COLUMNS.reduce((acc, status) => {
    acc[status] = filteredProjects.filter((project) => project.status === status);
    return acc;
  }, {}), [filteredProjects]);

  const projectsByDate = useMemo(() => {
    const groups = {};
    filteredProjects.forEach((project) => {
      const key = project.due_date || 'No due date';
      if (!groups[key]) groups[key] = [];
      groups[key].push(project);
    });
    return Object.entries(groups).sort(([a], [b]) => {
      if (a === 'No due date') return 1;
      if (b === 'No due date') return -1;
      return new Date(a) - new Date(b);
    });
  }, [filteredProjects]);

  const openProject = (projectId) => {
    setSelectedId(projectId);
    if (onProjectOpened) {
      onProjectOpened(projectId);
    }
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    if (!newProject.name.trim()) return;
    try {
      const created = await projectsService.create(newProject);
      setProjects((current) => [created, ...current]);
      setSelectedId(created.id);
      setShowForm(false);
      setNewProject({
        name: '',
        priority: 'medium',
        status: 'Planning',
        due_date: '',
        owner: '',
        progress: 0,
        key_next_action: '',
        notes: '',
        category: 'Personal',
      });
      setError('');
    } catch (createError) {
      setError('Failed to create project');
    }
  };

  const handleUpdate = async (projectId, patch) => {
    try {
      const updated = await projectsService.update(projectId, patch);
      setProjects((current) => current.map((project) => (
        project.id === projectId ? updated : project
      )));
      if (summary) {
        const nextSummary = await projectsService.getWeeklySummary();
        setSummary(nextSummary);
      }
      setError('');
    } catch (updateError) {
      setError('Failed to update project');
    }
  };

  const handleDelete = async (projectId) => {
    if (!window.confirm('Delete this project?')) return;
    try {
      await projectsService.delete(projectId);
      setProjects((current) => current.filter((project) => project.id !== projectId));
      if (selectedId === projectId) {
        setSelectedId(null);
      }
      setError('');
    } catch (deleteError) {
      setError('Failed to delete project');
    }
  };

  if (loading) return <div className="widget loading">Loading projects...</div>;
  if (error && !projects.length) return <div className="widget error">{error}</div>;

  return (
    <div className="widget projects-widget">
      <div className="widget-header projects-widget-header">
        <div>
          <h2>Projects</h2>
          <p className="projects-subtitle">Central command center for active and future projects</p>
        </div>
        <button className="btn-primary" type="button" onClick={() => setShowForm((current) => !current)}>
          <Plus size={16} /> New Project
        </button>
      </div>

      {summary && (
        <div className="projects-summary">
          <div className="summary-item">
            <span>Active</span>
            <strong>{summary.activeCount}</strong>
          </div>
          <div className="summary-item">
            <span>Touched this week</span>
            <strong>{summary.touchedThisWeek}</strong>
          </div>
          <div className="summary-item">
            <span>Completed this week</span>
            <strong>{summary.completedThisWeek}</strong>
          </div>
          <div className="summary-item">
            <span>Average progress</span>
            <strong>{summary.avgProgress}%</strong>
          </div>
        </div>
      )}

      {summary?.isSunday && summary.message && (
        <div className="projects-review-banner">{summary.message}</div>
      )}

      {showForm && (
        <form className="project-form" onSubmit={handleCreate}>
          <input
            type="text"
            placeholder="Project name"
            value={newProject.name}
            onChange={(event) => setNewProject((current) => ({ ...current, name: event.target.value }))}
            required
          />
          <div className="form-row">
            <select
              value={newProject.priority}
              onChange={(event) => setNewProject((current) => ({ ...current, priority: event.target.value }))}
            >
              {PRIORITY_OPTIONS.map((priority) => (
                <option key={priority} value={priority}>{priority}</option>
              ))}
            </select>
            <select
              value={newProject.status}
              onChange={(event) => setNewProject((current) => ({ ...current, status: event.target.value }))}
            >
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <div className="form-row">
            <input
              type="date"
              value={newProject.due_date}
              onChange={(event) => setNewProject((current) => ({ ...current, due_date: event.target.value }))}
            />
            <input
              type="text"
              placeholder="Owner"
              value={newProject.owner}
              onChange={(event) => setNewProject((current) => ({ ...current, owner: event.target.value }))}
            />
          </div>
          <div className="form-row">
            <select
              value={newProject.category}
              onChange={(event) => setNewProject((current) => ({ ...current, category: event.target.value }))}
            >
              {CATEGORY_OPTIONS.filter((option) => option !== 'All').map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
            <input
              type="number"
              min={0}
              max={100}
              placeholder="Progress %"
              value={newProject.progress}
              onChange={(event) => setNewProject((current) => ({ ...current, progress: Number(event.target.value) || 0 }))}
            />
          </div>
          <input
            type="text"
            placeholder="Key next action"
            value={newProject.key_next_action}
            onChange={(event) => setNewProject((current) => ({ ...current, key_next_action: event.target.value }))}
          />
          <textarea
            placeholder="Notes"
            value={newProject.notes}
            onChange={(event) => setNewProject((current) => ({ ...current, notes: event.target.value }))}
          />
          <button type="submit" className="btn-primary">Create Project</button>
        </form>
      )}

      <div className="projects-toolbar">
        <div className="projects-view-switch">
          {VIEW_OPTIONS.map((view) => {
            const Icon = view.icon;
            return (
              <button
                key={view.id}
                className={`projects-view-btn ${viewMode === view.id ? 'active' : ''}`}
                type="button"
                onClick={() => setViewMode(view.id)}
              >
                <Icon size={14} />
                {view.label}
              </button>
            );
          })}
        </div>
        <div className="projects-category-filter">
          {CATEGORY_OPTIONS.map((category) => (
            <button
              key={category}
              type="button"
              className={`projects-chip ${categoryFilter === category ? 'active' : ''}`}
              onClick={() => setCategoryFilter(category)}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="projects-inline-error">{error}</p>}

      {viewMode === 'table' && (
        <div className="projects-table-wrap">
          <table className="projects-table">
            <thead>
              <tr>
                <th>Project Name</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Due Date</th>
                <th>Owner</th>
                <th>Progress</th>
                <th>Next Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredProjects.map((project) => (
                <tr key={project.id} className={selectedId === project.id ? 'selected' : ''} onClick={() => openProject(project.id)}>
                  <td>{project.name}</td>
                  <td><span className={`priority ${project.priority}`}>{project.priority}</span></td>
                  <td>{project.status}</td>
                  <td>{formatDate(project.due_date)}</td>
                  <td>{project.owner || 'Unassigned'}</td>
                  <td>{project.progress}%</td>
                  <td>{project.key_next_action || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {viewMode === 'board' && (
        <div className="projects-board">
          {STATUS_COLUMNS.map((status) => (
            <div key={status} className="board-column">
              <h3>{status}</h3>
              <div className="board-cards">
                {(projectsByStatus[status] || []).map((project) => (
                  <button key={project.id} className="board-card" type="button" onClick={() => openProject(project.id)}>
                    <strong>{project.name}</strong>
                    <p>{project.key_next_action || 'No next action set'}</p>
                    <div className="board-meta">
                      <span className={`priority ${project.priority}`}>{project.priority}</span>
                      <span>{project.progress}%</span>
                    </div>
                  </button>
                ))}
                {!projectsByStatus[status]?.length && <p className="board-empty">No projects</p>}
              </div>
            </div>
          ))}
        </div>
      )}

      {viewMode === 'calendar' && (
        <div className="projects-calendar-view">
          {projectsByDate.map(([date, dateProjects]) => (
            <div key={date} className="calendar-group">
              <h3>{date === 'No due date' ? 'No Due Date' : formatDate(date)}</h3>
              <div className="calendar-projects">
                {dateProjects.map((project) => (
                  <button key={project.id} className="calendar-project" type="button" onClick={() => openProject(project.id)}>
                    <strong>{project.name}</strong>
                    <span>{project.status}</span>
                    <span>{project.progress}%</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {(viewMode === 'high' || viewMode === 'archive') && (
        <div className="projects-list-view">
          {filteredProjects.map((project) => (
            <button key={project.id} className="project-list-item" type="button" onClick={() => openProject(project.id)}>
              <strong>{project.name}</strong>
              <span>{project.status}</span>
              <span>{formatDate(project.due_date)}</span>
              <span>{project.progress}%</span>
            </button>
          ))}
          {!filteredProjects.length && <p className="empty-state">No projects in this view</p>}
        </div>
      )}

      {selectedProject && (
        <div className="project-detail-panel">
          <div className="project-detail-header">
            <h3>{selectedProject.name}</h3>
            <button className="btn-delete" type="button" onClick={() => handleDelete(selectedProject.id)}>Delete</button>
          </div>
          <div className="project-detail-grid">
            <div>
              <label>Status</label>
              <select
                value={selectedProject.status}
                onChange={(event) => handleUpdate(selectedProject.id, { status: event.target.value })}
              >
                {STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div>
              <label>Priority</label>
              <select
                value={selectedProject.priority}
                onChange={(event) => handleUpdate(selectedProject.id, { priority: event.target.value })}
              >
                {PRIORITY_OPTIONS.map((priority) => (
                  <option key={priority} value={priority}>{priority}</option>
                ))}
              </select>
            </div>
            <div>
              <label>Category</label>
              <select
                value={selectedProject.category}
                onChange={(event) => handleUpdate(selectedProject.id, { category: event.target.value })}
              >
                {CATEGORY_OPTIONS.filter((option) => option !== 'All').map((category) => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </div>
            <div>
              <label>Due Date</label>
              <input
                type="date"
                value={selectedProject.due_date || ''}
                onChange={(event) => handleUpdate(selectedProject.id, { due_date: event.target.value })}
              />
            </div>
            <div>
              <label>Owner</label>
              <input
                type="text"
                value={selectedProject.owner || ''}
                onChange={(event) => handleUpdate(selectedProject.id, { owner: event.target.value })}
              />
            </div>
            <div>
              <label>Progress %</label>
              <input
                type="number"
                min={0}
                max={100}
                value={selectedProject.progress}
                onChange={(event) => handleUpdate(selectedProject.id, { progress: Number(event.target.value) || 0 })}
              />
            </div>
          </div>
          <label>Key Next Action</label>
          <input
            type="text"
            value={selectedProject.key_next_action || ''}
            onChange={(event) => handleUpdate(selectedProject.id, { key_next_action: event.target.value })}
          />
          <label>Notes</label>
          <textarea
            value={selectedProject.notes || ''}
            onChange={(event) => handleUpdate(selectedProject.id, { notes: event.target.value })}
          />
          <div className="project-signals">
            {selectedProject.is_overdue && <span className="signal overdue">Overdue</span>}
            {selectedProject.is_stalled && <span className="signal stalled">No updates in 7 days</span>}
            {isDueToday(selectedProject.due_date) && <span className="signal today">Due today</span>}
          </div>
        </div>
      )}
    </div>
  );
}
