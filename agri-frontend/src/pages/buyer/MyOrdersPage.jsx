import { useCallback, useEffect, useMemo, useState } from 'react';
import { orderApi } from '../../api/orderApi';
import { AsyncButton } from '../../components/AsyncButton';
import { DataStateWrapper } from '../../components/DataStateWrapper';
import { StatusBadge } from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import {
  buildOrderDisplayNumberMap,
  formatAddisDateTime,
  formatCurrencyEtb,
  isRemovableOrderStatus,
} from '../../utils/formatters';

export function MyOrdersPage() {
  const { token } = useAuth();
  const [statusFilter, setStatusFilter] = useState('');
  const [orders, setOrders] = useState([]);
  const [selected, setSelected] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const orderNumbers = useMemo(() => buildOrderDisplayNumberMap(orders), [orders]);

  const loadOrders = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const data = await orderApi.list(token, statusFilter, signal);
      setOrders(data);
    } catch (err) {
      if (err?.code !== 'REQUEST_ABORTED') setError(err.message || 'Could not load orders.');
    } finally {
      setLoading(false);
    }
  }, [token, statusFilter]);

  useEffect(() => {
    const controller = new AbortController();
    loadOrders(controller.signal);
    return () => controller.abort();
  }, [loadOrders]);

  const inspectOrder = async (order) => {
    setSelected(order);
    try {
      const h = await orderApi.history(token, order.id);
      setHistory(h);
    } catch {
      setHistory([]);
    }
  };

  const cancelOrder = async (orderId) => {
    setBusyId(orderId);
    setError('');
    setMessage('');
    try {
      const updated = await orderApi.transition(token, orderId, 'CANCELLED', 'Cancelled by buyer');
      await loadOrders();
      if (!statusFilter || statusFilter === updated.status) {
        await inspectOrder(updated);
      } else if (selected?.id === orderId) {
        setSelected(null);
        setHistory([]);
      }
      setMessage('Order cancelled. You can recover it anytime before removing it.');
    } catch (err) {
      setError(err.message || 'Could not cancel order.');
    } finally {
      setBusyId(null);
    }
  };

  const recoverOrder = async (orderId) => {
    setBusyId(orderId);
    setError('');
    setMessage('');
    try {
      const updated = await orderApi.transition(token, orderId, 'PENDING', 'Recovered by buyer');
      await loadOrders();
      if (!statusFilter || statusFilter === updated.status) {
        await inspectOrder(updated);
      } else if (selected?.id === orderId) {
        setSelected(null);
        setHistory([]);
      }
      setMessage('Order recovered and restored to PENDING for seller review.');
    } catch (err) {
      setError(err.message || 'Could not recover order.');
    } finally {
      setBusyId(null);
    }
  };

  const removeOrder = async (orderId) => {
    setBusyId(orderId);
    setError('');
    setMessage('');
    try {
      await orderApi.remove(token, orderId);
      if (selected?.id === orderId) {
        setSelected(null);
        setHistory([]);
      }
      await loadOrders();
      setMessage('Order removed from history.');
    } catch (err) {
      setError(err.message || 'Could not remove order.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="page-header"><h1>My Purchase Requests</h1></div>
      {message ? <div className="alert alert-success">{message}</div> : null}
      <div className="card row-flex">
        <div className="form-field" style={{ width: 200, marginBottom: 0 }}>
          <label htmlFor="buyer-order-status">Filter by Status</label>
          <select
            id="buyer-order-status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setSelected(null);
              setHistory([]);
            }}
          >
            <option value="">All</option>
            <option value="PENDING">PENDING</option>
            <option value="ACCEPTED">ACCEPTED</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="REJECTED">REJECTED</option>
            <option value="CANCELLED">CANCELLED</option>
          </select>
        </div>
      </div>

      <DataStateWrapper loading={loading} error={error} empty={orders.length === 0} emptyMessage="You have no orders yet." onRetry={() => loadOrders()}>
        <div className="card">
          <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Seller</th>
                <th>Status</th>
                <th>Total</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td>{orderNumbers.has(o.id) ? `#${orderNumbers.get(o.id)}` : '—'}</td>
                  <td>{o.sellerName}</td>
                  <td><StatusBadge status={o.status} /></td>
                  <td>{formatCurrencyEtb(o.totalAmount)}</td>
                  <td>{formatAddisDateTime(o.createdAt)}</td>
                  <td style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => inspectOrder(o)}>Details</button>
                    {o.status === 'PENDING' ? (
                      <AsyncButton className="btn btn-danger btn-sm" loading={busyId === o.id} onClick={() => cancelOrder(o.id)}>
                        Cancel
                      </AsyncButton>
                    ) : null}
                    {o.status === 'CANCELLED' ? (
                      <AsyncButton className="btn btn-primary btn-sm" loading={busyId === o.id} onClick={() => recoverOrder(o.id)}>
                        Recover
                      </AsyncButton>
                    ) : null}
                    {isRemovableOrderStatus(o.status) ? (
                      <AsyncButton className="btn btn-danger btn-sm" loading={busyId === o.id} onClick={() => removeOrder(o.id)}>
                        Remove
                      </AsyncButton>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      </DataStateWrapper>

      {selected && orders.some((o) => o.id === selected.id) ? (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>
            {orderNumbers.has(selected.id) ? `Order #${orderNumbers.get(selected.id)}` : `${selected.status} Order`} — Items & History
          </h2>
          <ul>
            {selected.items.map((it) => (
              <li key={it.id}>{it.productName}: {it.quantity} {it.unit} × {formatCurrencyEtb(it.unitPrice)} = {formatCurrencyEtb(it.lineTotal)}</li>
            ))}
          </ul>
          <h3>Status History</h3>
          <ul>
            {history.map((h) => (
              <li key={h.id}>
                {formatAddisDateTime(h.changedAt)}: {h.fromStatus || 'NEW'} → <strong>{h.toStatus}</strong>
                {h.reason ? ` (${h.reason})` : ''}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
