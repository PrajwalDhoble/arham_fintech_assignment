import { useEffect, useState, useCallback } from 'react';
import http from '../api/http';
import socket from '../api/socket';
import SyncStatusBadge from '../components/SyncStatusBadge';

export default function Employees() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    http.get('/api/employees').then((res) => setData(res.data)).finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const onSync = () => load();
    socket.on('employees:sync', onSync);
    return () => socket.off('employees:sync', onSync);
  }, [load]);

  return (
    <div>
      <div className="page-header">
        <h1>Employees</h1>
        <SyncStatusBadge />
      </div>

      <div className="card">
        {loading && !data ? (
          <div className="loading">Loading...</div>
        ) : (
          <table>
            <thead>
              <tr><th>Employee ID</th><th>Name</th><th>Designation</th><th>Role</th><th>Email</th></tr>
            </thead>
            <tbody>
              {data.data.map((e) => (
                <tr key={e.employeeId}>
                  <td>{e.employeeId}</td>
                  <td>{e.name}</td>
                  <td>{e.designation}</td>
                  <td><span className={`badge ${e.role === 'MANAGEMENT' ? 'badge-blue' : 'badge-green'}`}>{e.role}</span></td>
                  <td>{e.email}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
