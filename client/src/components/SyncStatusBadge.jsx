import { useEffect, useState } from 'react';
import http from '../api/http';
import socket from '../api/socket';

function timeAgo(ts) {
  if (!ts) return 'never';
  const diff = Date.now() - ts;
  if (diff < 60000) return `${Math.round(diff / 1000)}s ago`;
  if (diff < 3600000) return `${Math.round(diff / 60000)}m ago`;
  return `${Math.round(diff / 3600000)}h ago`;
}

export default function SyncStatusBadge() {
  const [states, setStates] = useState([]);

  const refresh = () => {
    http.get('/api/sync/status').then((res) => setStates(res.data.data)).catch(() => {});
  };

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 15000);
    const onAny = () => refresh();
    socket.on('clients:sync', onAny);
    socket.on('trades:sync', onAny);
    socket.on('employees:sync', onAny);
    return () => {
      clearInterval(interval);
      socket.off('clients:sync', onAny);
      socket.off('trades:sync', onAny);
      socket.off('employees:sync', onAny);
    };
  }, []);

  if (!states.length) return null;

  const anyError = states.some((s) => s.status === 'error');
  const anyRunning = states.some((s) => s.status === 'running');
  const oldestSuccess = Math.min(...states.map((s) => s.lastSuccessAt || 0).filter(Boolean));

  const dotClass = anyError ? 'error' : anyRunning ? 'stale' : '';
  const label = anyError
    ? 'Sync issue - showing last known good data'
    : anyRunning
    ? 'Syncing with BSE...'
    : `Live · last synced ${timeAgo(oldestSuccess)}`;

  return (
    <div className="sync-status" title={states.map((s) => `${s.resource}: ${s.status}`).join(' · ')}>
      <span className={`sync-dot ${dotClass}`} />
      {label}
    </div>
  );
}
