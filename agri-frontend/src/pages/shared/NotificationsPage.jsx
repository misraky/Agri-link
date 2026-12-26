import { useCallback, useEffect, useMemo, useState } from 'react';
import { notificationApi } from '../../api/otherApis';
import { orderApi } from '../../api/orderApi';
import { AsyncButton } from '../../components/AsyncButton';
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
  const [busyId, setBusyId] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);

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
    setBusyId(id);
    setError('');
    try {
      await notificationApi.markRead(token, id);
      await load();
    } catch (err) {
      setError(err.message || 'Could not mark notification as read.');
    } finally {
      setBusyId(null);
    }
  };

  const markAllRead = async () => {
    setMarkingAll(true);
    setError('');
    try {
      await notificationApi.markAllRead(token);
      await load();
    } catch (err) {
      setError(err.message || 'Could not mark all notifications as read.');
    } finally {
      setMarkingAll(false);
    }
  };

  const removeNotification = async (id) => {
    setBusyId(id);
    setError('');
    try {
      await notificationApi.remove(token, id);
      await load();
    } catch (err) {
      setError(err.message || 'Could not remove notification.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="page-header"><h1>Notifications</h1></div>
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <input type="checkbox" checked={unreadOnly} onChange={(e) => setUnreadOnly(e.target.checked)} />
          Unread only
        </label>
        <AsyncButton className="btn btn-secondary btn-sm" loading={markingAll} onClick={markAllRead}>
          Mark All as Read
        </AsyncButton>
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
            {n.actorName && (
              <p style={{ margin: '0 0 6px', fontSize: '0.85rem', color: 'var(--muted)' }}>
                Action by <strong>{n.actorName}</strong>
              </p>
            )}
            <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
              {!n.read ? (
                <AsyncButton
                  className="btn btn-secondary btn-sm"
                  loading={busyId === n.id}
                  onClick={() => markRead(n.id)}
                >
                  Mark Read
                </AsyncButton>
              ) : (
                <AsyncButton
                  className="btn btn-danger btn-sm"
                  loading={busyId === n.id}
                  onClick={() => removeNotification(n.id)}
                >
                  Remove
                </AsyncButton>
              )}
            </div>
          </div>
        ))}
      </DataStateWrapper>
    </div>
  );
}
