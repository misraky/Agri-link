import { useEffect, useState } from 'react';
import { adminApi } from '../../api/otherApis';
import { DataStateWrapper } from '../../components/DataStateWrapper';
import { useAuth } from '../../context/AuthContext';
import { formatAddisDateTime } from '../../utils/formatters';

export function AuditSummaryPage() {
  const { token } = useAuth();
  const [summary, setSummary] = useState(null);
  const [audit, setAudit] = useState({ items: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    Promise.all([adminApi.summary(token, controller.signal), adminApi.audit(token, 0, controller.signal)])
      .then(([s, a]) => { setSummary(s); setAudit(a); })
      .catch((err) => { if (err?.code !== 'REQUEST_ABORTED') setError(err.message || 'Load failed.'); })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [token]);

  return (
    <div>
      <div className="page-header"><h1>Platform Summary & Audit Log</h1></div>
      <DataStateWrapper loading={loading} error={error}>
        {summary ? (
          <div className="grid-cards">
            <div className="card stat-card"><strong>Total Users</strong><div className="stat-value">{summary.totalUsers}</div></div>
            <div className="card stat-card"><strong>Active Sellers</strong><div className="stat-value">{summary.activeSellers}</div></div>
            <div className="card stat-card"><strong>Active Products</strong><div className="stat-value">{summary.activeProducts}</div></div>
            <div className="card stat-card"><strong>Total / Pending Orders</strong><div className="stat-value">{summary.totalOrders} / {summary.pendingOrders}</div></div>
          </div>
        ) : null}
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Recent Audit Entries</h2>
          {audit.items.length === 0 ? <p style={{ color: 'var(--muted)' }}>No audit entries recorded yet.</p> : (
            <div className="table-scroll">
            <table>
              <thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Entity</th><th>Details</th></tr></thead>
              <tbody>
                {audit.items.map((a) => (
                  <tr key={a.id}>
                    <td>{formatAddisDateTime(a.createdAt)}</td>
                    <td>{a.actorEmail || a.actorId}</td>
                    <td>{a.action}</td>
                    <td>{a.entityType}</td>
                    <td>{a.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          )}
        </div>
      </DataStateWrapper>
    </div>
  );
}
