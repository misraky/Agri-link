import { useCallback, useEffect, useState } from 'react';
import { reportApi } from '../../api/otherApis';
import { AsyncButton } from '../../components/AsyncButton';
import { DataStateWrapper } from '../../components/DataStateWrapper';
import { useAuth } from '../../context/AuthContext';
import { formatCurrencyEtb, triggerBlobDownload } from '../../utils/formatters';

export function ReportsPage() {
  const { token, role } = useAuth();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [groupBy, setGroupBy] = useState('category');
  const [sales, setSales] = useState(null);
  const [byStatus, setByStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [s, st] = await Promise.all([
        reportApi.sales(token, { groupBy, from, to }),
        reportApi.ordersByStatus(token, { from, to }),
      ]);
      setSales(s);
      setByStatus(st);
    } catch (err) {
      setError(err.message || 'Could not generate reports.');
    } finally {
      setLoading(false);
    }
  }, [token, groupBy, from, to]);

  useEffect(() => { loadReports(); }, [loadReports]);

  const handleExport = async (name) => {
    setExporting(true);
    setError('');
    try {
      const blob = await reportApi.exportCsv(token, name, { groupBy, from, to });
      triggerBlobDownload(blob, `agrilink-${name}.csv`);
    } catch (err) {
      setError(err.message || 'CSV export failed.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div>
      <div className="page-header"><h1>{role === 'ADMIN' ? 'Platform Reports' : 'Sales & Order Reports'}</h1></div>
      <div className="card row-flex">
        <div className="form-field">
          <label htmlFor="rep-from">From</label>
          <input id="rep-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="rep-to">To</label>
          <input id="rep-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        {role === 'ADMIN' ? (
          <div className="form-field">
            <label htmlFor="rep-grp">Group Sales By</label>
            <select id="rep-grp" value={groupBy} onChange={(e) => setGroupBy(e.target.value)}>
              <option value="category">Category</option>
              <option value="seller">Seller</option>
            </select>
          </div>
        ) : null}
        <button type="button" className="btn btn-primary" style={{ marginBottom: 12 }} onClick={loadReports}>
          Apply Range
        </button>
      </div>

      <DataStateWrapper loading={loading} error={error} onRetry={loadReports}>
        {sales ? (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h2 style={{ margin: 0 }}>Completed Sales by {sales.groupBy}</h2>
              <AsyncButton className="btn btn-secondary btn-sm" loading={exporting} onClick={() => handleExport('sales')}>
                Export Sales CSV
              </AsyncButton>
            </div>
            {sales.rows.length === 0 ? (
              <p style={{ color: 'var(--muted)' }}>No completed sales data for the selected date range.</p>
            ) : (
              <div className="table-scroll">
              <table>
                <thead>
                  <tr><th>Group</th><th>Completed Orders</th><th>Total Quantity</th><th>Revenue</th></tr>
                </thead>
                <tbody>
                  {sales.rows.map((r) => (
                    <tr key={r.groupKey}>
                      <td>{r.groupLabel}</td>
                      <td>{r.orderCount}</td>
                      <td>{r.totalQuantity}</td>
                      <td>{formatCurrencyEtb(r.totalRevenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            )}
          </div>
        ) : null}

        {byStatus ? (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h2 style={{ margin: 0 }}>Orders by Status (Total: {byStatus.totalOrders})</h2>
              <AsyncButton className="btn btn-secondary btn-sm" loading={exporting} onClick={() => handleExport('orders-by-status')}>
                Export Status CSV
              </AsyncButton>
            </div>
            <div className="table-scroll">
            <table>
              <thead>
                <tr><th>Status</th><th>Orders</th><th>Amount</th></tr>
              </thead>
              <tbody>
                {byStatus.rows.map((r) => (
                  <tr key={r.status}>
                    <td>{r.status}</td>
                    <td>{r.orderCount}</td>
                    <td>{formatCurrencyEtb(r.totalAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        ) : null}
      </DataStateWrapper>
    </div>
  );
}
