import { useEffect, useState, useCallback } from 'react';
import http from '../api/http';
import socket from '../api/socket';
import SyncStatusBadge from '../components/SyncStatusBadge';

export default function Trades() {
  const [page, setPage] = useState(1);
  const [clientId, setClientId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    http.get('/api/trades', {
      params: {
        page,
        pageSize: 50,
        clientId: clientId || undefined,
        from: from ? new Date(from).getTime() : undefined,
        to: to ? new Date(to).getTime() + 86399999 : undefined,
      },
    }).then((res) => setResult(res.data)).finally(() => setLoading(false));
  }, [page, clientId, from, to]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const onSync = () => load();
    socket.on('trades:sync', onSync);
    return () => socket.off('trades:sync', onSync);
  }, [load]);

  return (
    <div>
      <div className="page-header">
        <h1>Trades</h1>
        <SyncStatusBadge />
      </div>

      <div className="card">
        <div className="filters">
          <input placeholder="Client ID (e.g. CLI00001)" value={clientId} onChange={(e) => { setClientId(e.target.value); setPage(1); }} />
          <input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} />
          <input type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} />
        </div>

        {loading && !result ? (
          <div className="loading">Loading...</div>
        ) : (
          <>
            <table>
              <thead>
                <tr>
                  <th>Trade ID</th><th>Client</th><th>Symbol</th><th>Side</th><th>Qty</th><th>Price</th><th>Value</th><th>Brokerage</th><th>Date</th>
                </tr>
              </thead>
              <tbody>
                {result.data.map((t) => (
                  <tr key={t.tradeId}>
                    <td>{t.tradeId}</td>
                    <td>{t.clientId}</td>
                    <td>{t.symbol}</td>
                    <td><span className={`badge ${t.side === 'BUY' ? 'badge-green' : 'badge-red'}`}>{t.side}</span></td>
                    <td>{t.quantity}</td>
                    <td>{t.price?.toFixed(2)}</td>
                    <td>{t.value?.toFixed(2)}</td>
                    <td>{t.brokerage?.toFixed(2)}</td>
                    <td>{new Date(t.tradeDate).toLocaleDateString()}</td>
                  </tr>
                ))}
                {result.data.length === 0 && (
                  <tr><td colSpan={9} className="muted">No trades match your filters.</td></tr>
                )}
              </tbody>
            </table>
            <div className="pagination">
              <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Prev</button>
              <span>Page {result.page} of {result.totalPages} · {result.totalRecords} trades</span>
              <button disabled={page >= result.totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
