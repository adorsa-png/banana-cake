import { useState } from 'react';
import { Navigate, NavLink, Route, Routes } from 'react-router-dom';
import { SimulationPage } from './features/simulation/pages/SimulationPage.jsx';
import { HistoryPage } from './features/simulation/pages/HistoryPage.jsx';

export default function App() {
  const [theme, setTheme] = useState(() =>
    document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light',
  );

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('theme', next);
    setTheme(next);
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>
          <span className="brand-mark" aria-hidden="true" />
          Disk Scheduling Simulator
        </h1>
        <div className="header-right">
          <nav>
            <NavLink to="/" end>
              Simulation
            </NavLink>
            <NavLink to="/history">History</NavLink>
          </nav>
          <button
            type="button"
            className="secondary small theme-toggle"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? '☀ Light' : '☾ Dark'}
          </button>
        </div>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<SimulationPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
