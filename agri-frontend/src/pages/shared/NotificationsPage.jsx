import { useCallback, useEffect, useMemo, useState } from 'react';
import { notificationApi } from '../../api/otherApis';
import { orderApi } from '../../api/orderApi';
import { DataStateWrapper } from '../../components/DataStateWrapper';
import { useAuth } from '../../context/AuthContext';
import {
  buildOrderDisplayNumberMap,
  formatAddisDateTime,
  formatNotificationMessage,
} from '../../utils/formatters';

export function NotificationsPage() {
  const { token } = useAuth();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [items, setItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const orderNumbers = useMemo(() => buildOrderDisplayNumberMap(orders), [orders]);
  const orderStatusById = useMemo(
    () => new Map(orders.map((o) => [o.id, o.status])),
    [orders]
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [notifList, orderList] = await Promise.all([
        notificationApi.list(token, unreadOnly),
        orderApi.list(token).catch(() => []),
      ]);
      setItems(notifList);
      setOrders(Array.isArray(orderList) ? orderList : []);
    } catch (err) {
      setError(err.message || 'Could not load notifications.');
    } finally {
      setLoading(false);
    }
  }, [token, unreadOnly]);

  useEffect(() => { load(); }, [load]);

  const markRead = async (id) => {
    await notificationApi.markRead(token, id);
    await load();
  };

  const markAllRead = async () => {
    await notificationApi.markAllRead(token);
    await load();
  };

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Notifications</h1>
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <input type="checkbox" checked={unreadOnly} onChange={(e) => setUnreadOnly(e.target.checked)} />
          Unread only
        </label>
        <button type="button" className="btn btn-secondary btn-sm" onClick={markAllRead}>Mark All as Read</button>
      </div>
      <DataStateWrapper loading={loading} error={error} empty={items.length === 0} emptyMessage="No notifications to display." onRetry={load}>
        {items.map((n) => (
          <div key={n.id} className="card" style={{ borderLeft: n.read ? '4px solid var(--border)' : '4px solid var(--green-bright)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <strong>{n.title}</strong>
              <span style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>{formatAddisDateTime(n.createdAt)}</span>
            </div>
            <p style={{ margin: '6px 0' }}>
              {formatNotificationMessage(n, orderNumbers, orderStatusById)}
            </p>
            {!n.read ? (
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => markRead(n.id)}>Mark Read</button>
            ) : null}
          </div>
        ))}
      </DataStateWrapper>
    </div>
  );
}
