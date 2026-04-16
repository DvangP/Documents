import React from 'react';
import MetricsWidget from './MetricsWidget';
import NotesWidget from './NotesWidget';
import TodosWidget from './TodosWidget';
import CalendarWidget from './CalendarWidget';
import '../styles/Dashboard.css';
import { LogOut, Moon, Sun } from 'lucide-react';

export default function Dashboard({ user, onLogout }) {
  const [isDarkMode, setIsDarkMode] = React.useState(() => {
    const saved = localStorage.getItem('darkMode');
    return saved !== null ? JSON.parse(saved) : true;
  });

  React.useEffect(() => {
    localStorage.setItem('darkMode', JSON.stringify(isDarkMode));
    document.body.classList.toggle('dark-mode', isDarkMode);
  }, [isDarkMode]);

  return (
    <div className={`dashboard ${isDarkMode ? 'dark-mode' : 'light-mode'}`}>
      <header className="dashboard-header">
        <div className="header-left">
          <h1>📊 Dashboard</h1>
          <p>Welcome, {user?.username}</p>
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

      <main className="dashboard-grid">
        <div className="grid-span-2">
          <MetricsWidget />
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
    </div>
  );
}
