import { useEffect, useState, useCallback, useRef } from 'react';
import http from '../api/http';
import socket from '../api/socket';
import SyncStatusBadge from '../components/SyncStatusBadge';

function kycBadge(status) {
  if (status === 'VERIFIED') return <span className="badge badge-green">VERIFIED</span>;
  if (status === 'PENDING') return <span className="badge badge-yellow">PENDING</span>;
  return <span className="badge badge-red">REJECTED</span>;
}

export default function Clients() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [kycStatus, setKycStatus] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const debounceRef = useRef(null);

  const load = useCallback(() => {
    setLoading(true);
    http.get('/api/clients', { params: { page, pageSize: 25, search: search || undefined, kycStatus: kycStatus || undefined } })
      .then((res) => setResult(res.data))
      .finally(() => setLoading(false));
  }, [page, search, kycStatus]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const onSync = () => load();
    socket.on('clients:sync', onSync);
    return () => socket.off('clients:sync', onSync);
  }, [load]);

  // Debounce search typing
  const onSearchChange = (val) => {
    setSearch(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setPage(1), 300);
  };

  return (
    <div>
      <div className="page-header">
        <h1>Clients</h1>
        <SyncStatusBadge />
      </div>

      <div className="card">
        <div className="filters">
          <input placeholder="Search name, client ID, email..." value={search} onChange={(e) => onSearchChange(e.target.value)} />
          <select value={kycStatus} onChange={(e) => { setKycStatus(e.target.value); setPage(1); }}>
            <option value="">All KYC statuses</option>
            <option value="VERIFIED">Verified</option>
            <option value="PENDING">Pending</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>

        {loading && !result ? (
          <div className="loading">Loading...</div>
        ) : (
          <>
            <table>
              <thead>
                <tr>
                  <th>Client ID</th><th>Name</th><th>City</th><th>PAN</th><th>Email</th><th>KYC</th>
                </tr>
              </thead>
              <tbody>
                {result.data.map((c) => (
                  <tr key={c.clientId}>
                    <td>{c.clientId}</td>
                    <td>{c.name}</td>
                    <td>{c.city}</td>
                    <td>{c.pan}</td>
                    <td>{c.email}</td>
                    <td>{kycBadge(c.kycStatus)}</td>
                  </tr>
                ))}
                {result.data.length === 0 && (
                  <tr><td colSpan={6} className="muted">No clients match your filters.</td></tr>
                )}
              </tbody>
            </table>
            <div className="pagination">
              <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Prev</button>
              <span>Page {result.page} of {result.totalPages} · {result.totalRecords} clients</span>
              <button disabled={page >= result.totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
