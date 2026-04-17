import React from 'react';
import MetricsWidget from './MetricsWidget';
import NotesWidget from './NotesWidget';
import TodosWidget from './TodosWidget';
import CalendarWidget from './CalendarWidget';
import FocusPage from './FocusPage';
import ProjectsWidget from './ProjectsWidget';
import '../styles/Dashboard.css';
import { LogOut, Moon, Sun } from 'lucide-react';

export default function Dashboard({ user, onLogout }) {
  const [isDarkMode, setIsDarkMode] = React.useState(() => {
    // Theme preference is local-only UI state, so localStorage is appropriate here.
    const saved = localStorage.getItem('darkMode');
    return saved !== null ? JSON.parse(saved) : true;
  });
  const [activeTab, setActiveTab] = React.useState('workspace');
  const [selectedWorkspaceProjectId, setSelectedWorkspaceProjectId] = React.useState(null);

  React.useEffect(() => {
    // Persist the preference and mirror it on <body> for global styles outside this component.
    localStorage.setItem('darkMode', JSON.stringify(isDarkMode));
    document.body.classList.toggle('dark-mode', isDarkMode);
  }, [isDarkMode]);

  return (
    <div className={`dashboard ${isDarkMode ? 'dark-mode' : 'light-mode'}`}>
      <header className="dashboard-header">
        <div className="header-left">
          <h1>📊 Dashboard</h1>
          <p>Welcome, {user?.username}</p>
          <div className="dashboard-tabs" role="tablist" aria-label="Dashboard sections">
            <button
              className={`dashboard-tab ${activeTab === 'workspace' ? 'active' : ''}`}
              onClick={() => setActiveTab('workspace')}
              type="button"
            >
              Workspace
            </button>
            <button
              className={`dashboard-tab ${activeTab === 'focus' ? 'active' : ''}`}
              onClick={() => setActiveTab('focus')}
              type="button"
            >
              Focus
            </button>
            <button
              className={`dashboard-tab ${activeTab === 'system' ? 'active' : ''}`}
              onClick={() => setActiveTab('system')}
              type="button"
            >
              System Metrics
            </button>
          </div>
        </div>
        <div className="header-right">
          <button
            className="btn-icon"
            onClick={() => setIsDarkMode(!isDarkMode)}
            title="Toggle dark mode"
          >
            {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <button className="btn-logout" onClick={onLogout} title="Logout">
            <LogOut size={18} /> Logout
          </button>
        </div>
      </header>

      {activeTab === 'workspace' ? (
        <main className="dashboard-grid">
          <div className="grid-span-2">
            <ProjectsWidget
              selectedProjectId={selectedWorkspaceProjectId}
              onProjectOpened={(projectId) => setSelectedWorkspaceProjectId(projectId)}
            />
          </div>
          <div className="grid-span-2">
            <NotesWidget />
          </div>
          <div className="grid-span-2">
            <TodosWidget />
          </div>
          <div className="grid-span-2">
            <CalendarWidget />
          </div>
        </main>
      ) : activeTab === 'focus' ? (
        <FocusPage
          onOpenProjectInWorkspace={(projectId) => {
            setSelectedWorkspaceProjectId(projectId);
            setActiveTab('workspace');
          }}
        />
      ) : (
        <main className="dashboard-page">
          <MetricsWidget />
        </main>
      )}
    </div>
  );
}
