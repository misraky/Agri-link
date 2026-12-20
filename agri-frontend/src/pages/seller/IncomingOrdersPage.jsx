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

export function IncomingOrdersPage() {
  const { token } = useAuth();
  const [orders, setOrders] = useState([]);
  const [selected, setSelected] = useState(null);
  const [history, setHistory] = useState([]);
  const [rejectReason, setRejectReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const orderNumbers = useMemo(() => buildOrderDisplayNumberMap(orders), [orders]);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setOrders(await orderApi.list(token));
    } catch (err) {
      setError(err.message || 'Could not load incoming orders.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { loadOrders(); }, [loadOrders]);

  const selectOrder = async (o) => {
    setSelected(o);
    setRejectReason('');
    try {
      setHistory(await orderApi.history(token, o.id));
    } catch {
      setHistory([]);
    }
  };

  const applyTransition = async (targetStatus) => {
    if (!selected) return;
    if (targetStatus === 'REJECTED' && !rejectReason.trim()) {
      setError('Please enter a reason before rejecting an order.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const updated = await orderApi.transition(token, selected.id, targetStatus, rejectReason);
      await loadOrders();
      await selectOrder(updated);
    } catch (err) {
      setError(err.message || 'Transition failed.');
    } finally {
      setBusy(false);
    }
  };

  const removeOrder = async (orderId) => {
    setBusyId(orderId);
    setError('');
    try {
      await orderApi.remove(token, orderId);
      if (selected?.id === orderId) {
        setSelected(null);
        setHistory([]);
      }
      await loadOrders();
    } catch (err) {
      setError(err.message || 'Could not remove order.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="page-header"><h1>Incoming Purchase Requests</h1></div>
      {error ? <div className="alert alert-error" role="alert">{error}</div> : null}
      <DataStateWrapper loading={loading} empty={orders.length === 0} emptyMessage="No incoming orders yet." onRetry={loadOrders}>
        <div className="card">
          <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Buyer</th>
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
                  <td>{o.buyerName}</td>
                  <td><StatusBadge status={o.status} /></td>
                  <td>{formatCurrencyEtb(o.totalAmount)}</td>
                  <td>{formatAddisDateTime(o.createdAt)}</td>
                  <td style={{ display: 'flex', gap: 6 }}>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => selectOrder(o)}>Open</button>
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
            {orderNumbers.has(selected.id) ? `Order #${orderNumbers.get(selected.id)}` : 'Order'} — <StatusBadge status={selected.status} />
          </h2>
          <p><strong>Buyer:</strong> {selected.buyerName} {selected.note ? `· Note: ${selected.note}` : ''}</p>
          <ul>
            {selected.items.map((it) => (
              <li key={it.id}>{it.productName}: {it.quantity} {it.unit} × {formatCurrencyEtb(it.unitPrice)} = {formatCurrencyEtb(it.lineTotal)}</li>
            ))}
          </ul>
          {selected.status === 'PENDING' ? (
            <div style={{ marginTop: 12 }}>
              <div className="form-field">
                <label htmlFor="rej-reason">Rejection Reason (required if rejecting)</label>
                <input id="rej-reason" value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} />
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <AsyncButton loading={busy} onClick={() => applyTransition('ACCEPTED')}>Accept Order</AsyncButton>
                <AsyncButton className="btn btn-danger" loading={busy} onClick={() => applyTransition('REJECTED')}>Reject Order</AsyncButton>
              </div>
            </div>
          ) : null}
          {selected.status === 'ACCEPTED' ? (
            <AsyncButton loading={busy} onClick={() => applyTransition('COMPLETED')}>Mark Completed</AsyncButton>
          ) : null}
          <h3>History</h3>
          <ul>
            {history.map((h) => (
              <li key={h.id}>{formatAddisDateTime(h.changedAt)}: {h.fromStatus || 'NEW'} → {h.toStatus} {h.reason ? `(${h.reason})` : ''}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
