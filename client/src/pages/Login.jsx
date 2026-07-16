import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(username, password);
      navigate('/clients');
    } catch (err) {
      setError(err.response?.data?.error === 'INVALID_CREDENTIALS' ? 'Invalid username or password' : 'Login failed - is the server running?');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-shell">
      <form className="login-card" onSubmit={submit}>
        <h2>Arham Fintech</h2>
        <p className="muted" style={{ marginTop: -8, marginBottom: 18 }}>Internal Operations Portal</p>
        {error && <div className="error">{error}</div>}
        <input placeholder="Employee ID (e.g. EMP001)" value={username} onChange={(e) => setUsername(e.target.value)} autoFocus />
        <input placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button type="submit" disabled={loading}>{loading ? 'Signing in...' : 'Sign in'}</button>
        <div className="hint">
          Demo credentials: run <code>npm run seed:users</code> in <code>server/</code> after first boot, then use
          any printed Employee ID (e.g. <b>EMP001</b> for management, <b>EMP004</b> for an RM) with the password
          from <code>SEED_USER_PASSWORD</code> in <code>server/.env</code> (default <b>password123</b>).
        </div>
      </form>
    </div>
  );
}
