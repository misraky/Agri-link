import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../../api/otherApis';
import { productApi } from '../../api/productApi';
import { DataStateWrapper } from '../../components/DataStateWrapper';
import { StatusBadge } from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { formatCurrencyEtb } from '../../utils/formatters';

export function ModerationPage() {
  const { token } = useAuth();
  const [active, setActive] = useState([]);
  const [hidden, setHidden] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [act, hid] = await Promise.all([
        productApi.search(token, { status: 'ACTIVE', size: 50 }),
        adminApi.hiddenProducts(token, 0),
      ]);
      setActive(act.items);
      setHidden(hid.items);
    } catch (err) {
      setError(err.message || 'Could not load moderation lists.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { load(); }, [load]);

  const moderate = async (id, hide) => {
    setError('');
    try {
      if (hide) await adminApi.hideProduct(token, id);
      else await adminApi.restoreProduct(token, id);
      await load();
    } catch (err) {
      setError(err.message || 'Moderation failed.');
    }
  };

  return (
    <div>
      <div className="page-header"><h1>Listing Moderation</h1></div>
      {error ? <div className="alert alert-error" role="alert">{error}</div> : null}
      <DataStateWrapper loading={loading}>
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Hidden Listings Queue ({hidden.length})</h2>
          {hidden.length === 0 ? <p style={{ color: 'var(--muted)' }}>No hidden listings.</p> : (
            <div className="table-scroll">
            <table>
              <thead><tr><th>Product</th><th>Seller</th><th>Price</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {hidden.map((p) => (
                  <tr key={p.id}>
                    <td>{p.name}</td><td>{p.seller?.fullName}</td><td>{formatCurrencyEtb(p.price)}</td>
                    <td><StatusBadge status={p.status} /></td>
                    <td><button type="button" className="btn btn-primary btn-sm" onClick={() => moderate(p.id, false)}>Restore</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          )}
        </div>
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Active Listings ({active.length})</h2>
          <div className="table-scroll">
          <table>
            <thead><tr><th>Product</th><th>Seller</th><th>Price</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {active.map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td><td>{p.seller?.fullName}</td><td>{formatCurrencyEtb(p.price)}</td>
                  <td><StatusBadge status={p.status} /></td>
                  <td><button type="button" className="btn btn-danger btn-sm" onClick={() => moderate(p.id, true)}>Hide</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      </DataStateWrapper>
    </div>
  );
}
