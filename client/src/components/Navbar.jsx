import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const links = [
    { to: '/clients', label: 'Clients' },
    { to: '/trades', label: 'Trades' },
    { to: '/my-clients', label: 'My Clients' },
    { to: '/employees', label: 'Employees' },
    { to: '/incentives', label: 'Incentives' },
  ];

  return (
    <div className="navbar">
      <div className="brand">
        Arham Fintech
        <small>Internal Operations Portal</small>
      </div>
      {links.map((l) => (
        <NavLink key={l.to} to={l.to} className={({ isActive }) => (isActive ? 'active' : '')}>
          {l.label}
        </NavLink>
      ))}
      <div className="spacer" />
      {user && (
        <div className="user-box">
          <b>{user.name}</b>
          {user.employeeId} · {user.role}
          <button className="logout" onClick={() => { logout(); navigate('/login'); }}>
            Log out
          </button>
        </div>
      )}
    </div>
  );
}
