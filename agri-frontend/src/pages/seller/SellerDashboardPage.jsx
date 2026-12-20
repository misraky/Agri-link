import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { orderApi } from '../../api/orderApi';
import { productApi } from '../../api/productApi';
import { DataStateWrapper } from '../../components/DataStateWrapper';
import { useAuth } from '../../context/AuthContext';

export function SellerDashboardPage() {
  const { token } = useAuth();
  const [lowStock, setLowStock] = useState([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    Promise.all([
      productApi.lowStock(token, controller.signal),
      orderApi.list(token, 'PENDING', controller.signal),
    ])
      .then(([ls, pending]) => {
        setLowStock(ls);
        setPendingCount(pending.length);
      })
      .catch((err) => {
        if (err?.code !== 'REQUEST_ABORTED') setError(err.message || 'Dashboard could not load.');
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [token]);

  return (
    <div>
      <div className="page-header"><h1>Seller Dashboard</h1></div>
      <DataStateWrapper loading={loading} error={error}>
        <div className="grid-cards">
          <div className="card stat-card">
            <h2 style={{ marginTop: 0, fontSize: '1.05rem' }}>Pending Orders</h2>
            <p className="stat-value">{pendingCount}</p>
            <Link to="/seller/orders" className="btn btn-primary btn-sm">Review Incoming Orders</Link>
          </div>
          <div className="card stat-card">
            <h2 style={{ marginTop: 0, fontSize: '1.05rem' }}>Low-Stock Alerts</h2>
            <p className="stat-value" style={{ color: lowStock.length > 0 ? 'var(--warn)' : 'var(--green-dark)' }}>
              {lowStock.length}
            </p>
            <Link to="/seller/products" className="btn btn-secondary btn-sm">Manage Catalogue</Link>
          </div>
        </div>
        <div className="card">
          <h2 style={{ marginTop: 0, fontSize: '1.05rem' }}>Low-Stock Products</h2>
          {lowStock.length === 0 ? (
            <p style={{ color: 'var(--muted)' }}>All active products are above their low-stock thresholds.</p>
          ) : (
            <ul>
              {lowStock.map((p) => (
                <li key={p.id}>
                  <strong>{p.name}</strong>: {p.quantity} {p.unit} remaining (threshold {p.lowStockThreshold})
                </li>
              ))}
            </ul>
          )}
        </div>
      </DataStateWrapper>
    </div>
  );
}
