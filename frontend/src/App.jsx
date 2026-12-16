import { Navigate, NavLink, Route, Routes } from 'react-router-dom';
import { SimulationPage } from './features/simulation/pages/SimulationPage.jsx';
import { HistoryPage } from './features/simulation/pages/HistoryPage.jsx';

export default function App() {
  return (
    <div className="app">
      <header className="app-header">
        <h1>
          <span className="brand-mark" aria-hidden="true" />
          Disk Scheduling Simulator
        </h1>
        <nav>
          <NavLink to="/" end>
            Simulation
          </NavLink>
          <NavLink to="/history">History</NavLink>
        </nav>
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
