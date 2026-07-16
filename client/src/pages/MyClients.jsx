import { useEffect, useState, useCallback } from 'react';
import http from '../api/http';
import socket from '../api/socket';
import SyncStatusBadge from '../components/SyncStatusBadge';
import { useAuth } from '../context/AuthContext';

export default function MyClients() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    http.get('/api/mappings/my-clients').then((res) => setData(res.data)).finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const onSync = () => load();
    socket.on('clients:sync', onSync);
    socket.on('employees:sync', onSync);
    return () => { socket.off('clients:sync', onSync); socket.off('employees:sync', onSync); };
  }, [load]);

  return (
    <div>
      <div className="page-header">
        <h1>My Clients</h1>
        <SyncStatusBadge />
      </div>

      <div className="card">
        {loading && !data ? (
          <div className="loading">Loading...</div>
        ) : (
          <>
            <p className="muted" style={{ marginTop: 0 }}>
              Clients mapped to {user?.name} ({user?.employeeId}) · {data.totalRecords} total
            </p>
            <table>
              <thead>
                <tr><th>Client ID</th><th>Name</th><th>City</th><th>Email</th><th>KYC</th></tr>
              </thead>
              <tbody>
                {data.data.map((c) => (
                  <tr key={c.clientId}>
                    <td>{c.clientId}</td>
                    <td>{c.name}</td>
                    <td>{c.city}</td>
                    <td>{c.email}</td>
                    <td>{c.kycStatus}</td>
                  </tr>
                ))}
                {data.data.length === 0 && (
                  <tr><td colSpan={5} className="muted">No clients mapped to you yet.</td></tr>
                )}
              </tbody>
            </table>
          </>
        )}
      </div>
    </div>
  );
}
