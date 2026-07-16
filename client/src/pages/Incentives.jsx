import { useEffect, useState, useCallback } from 'react';
import http from '../api/http';
import socket from '../api/socket';
import SyncStatusBadge from '../components/SyncStatusBadge';
import { useAuth } from '../context/AuthContext';

function fmtMoney(n) {
  return `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

export default function Incentives() {
  const { user } = useAuth();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    http.get('/api/incentives').then((res) => setResult(res.data)).finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const onSync = () => load();
    socket.on('trades:sync', onSync);
    socket.on('clients:sync', onSync);
    socket.on('employees:sync', onSync);
    return () => {
      socket.off('trades:sync', onSync);
      socket.off('clients:sync', onSync);
      socket.off('employees:sync', onSync);
    };
  }, [load]);

  return (
    <div>
      <div className="page-header">
        <h1>Incentives</h1>
        <SyncStatusBadge />
      </div>

      {loading && !result ? (
        <div className="card"><div className="loading">Loading...</div></div>
      ) : result.scope === 'ALL' ? (
        <ManagementView data={result.data} />
      ) : (
        <SelfView data={result.data} name={user?.name} />
      )}
    </div>
  );
}

function ManagementView({ data }) {
  const totalIncentive = data.reduce((s, r) => s + r.incentiveAmount, 0);
  const totalBrokerage = data.reduce((s, r) => s + r.totalBrokerage, 0);
  return (
    <>
      <div className="stat-grid">
        <div className="stat-card"><div className="label">Total RMs</div><div className="value">{data.length}</div></div>
        <div className="stat-card"><div className="label">Total Brokerage</div><div className="value">{fmtMoney(totalBrokerage)}</div></div>
        <div className="stat-card"><div className="label">Total Incentive Payout</div><div className="value">{fmtMoney(totalIncentive)}</div></div>
      </div>
      <div className="card">
        <table>
          <thead>
            <tr><th>Employee</th><th>Clients</th><th>Trades</th><th>Brokerage</th><th>Rate</th><th>Incentive</th></tr>
          </thead>
          <tbody>
            {data.map((r) => (
              <tr key={r.employeeId}>
                <td>{r.name} <span className="muted">({r.employeeId})</span></td>
                <td>{r.clientCount}</td>
                <td>{r.tradeCount}</td>
                <td>{fmtMoney(r.totalBrokerage)}</td>
                <td>{Math.round(r.incentiveRate * 100)}%</td>
                <td><b>{fmtMoney(r.incentiveAmount)}</b></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function SelfView({ data, name }) {
  return (
    <>
      <div className="stat-grid">
        <div className="stat-card"><div className="label">Mapped Clients</div><div className="value">{data.clientCount}</div></div>
        <div className="stat-card"><div className="label">Total Trades</div><div className="value">{data.tradeCount}</div></div>
        <div className="stat-card"><div className="label">Total Brokerage</div><div className="value">{fmtMoney(data.totalBrokerage)}</div></div>
        <div className="stat-card"><div className="label">Your Incentive ({Math.round(data.incentiveRate * 100)}%)</div><div className="value">{fmtMoney(data.incentiveAmount)}</div></div>
      </div>
      <div className="card">
        <p className="muted" style={{ marginTop: 0 }}>Breakdown by client, {name}</p>
        <table>
          <thead>
            <tr><th>Client</th><th>Trades</th><th>Brokerage</th><th>Your Incentive</th></tr>
          </thead>
          <tbody>
            {data.breakdown.map((b) => (
              <tr key={b.clientId}>
                <td>{b.clientName} <span className="muted">({b.clientId})</span></td>
                <td>{b.tradeCount}</td>
                <td>{fmtMoney(b.totalBrokerage)}</td>
                <td><b>{fmtMoney(b.incentiveAmount)}</b></td>
              </tr>
            ))}
            {data.breakdown.length === 0 && (
              <tr><td colSpan={4} className="muted">No trades yet for your mapped clients.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
