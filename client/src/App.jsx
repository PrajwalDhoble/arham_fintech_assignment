import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Clients from './pages/Clients';
import Trades from './pages/Trades';
import MyClients from './pages/MyClients';
import Employees from './pages/Employees';
import Incentives from './pages/Incentives';

function Shell({ children }) {
  return (
    <div className="app-shell">
      <Navbar />
      <div className="main-content">{children}</div>
    </div>
  );
}

export default function App() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/clients" replace /> : <Login />} />
      <Route path="/clients" element={<ProtectedRoute><Shell><Clients /></Shell></ProtectedRoute>} />
      <Route path="/trades" element={<ProtectedRoute><Shell><Trades /></Shell></ProtectedRoute>} />
      <Route path="/my-clients" element={<ProtectedRoute><Shell><MyClients /></Shell></ProtectedRoute>} />
      <Route path="/employees" element={<ProtectedRoute><Shell><Employees /></Shell></ProtectedRoute>} />
      <Route path="/incentives" element={<ProtectedRoute><Shell><Incentives /></Shell></ProtectedRoute>} />
      <Route path="*" element={<Navigate to={user ? '/clients' : '/login'} replace />} />
    </Routes>
  );
}
