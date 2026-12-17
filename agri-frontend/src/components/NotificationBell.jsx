import { useNavigate } from 'react-router-dom';

export function NotificationBell({ unreadCount, offline }) {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      className="bell-btn"
      onClick={() => navigate('/notifications')}
      aria-label={`Notifications, ${unreadCount} unread`}
      title={offline ? 'Notification polling offline' : 'View notifications'}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      </svg>
      <span>Notifications</span>
      <span className={`bell-count${unreadCount > 0 ? ' is-unread' : ''}`}>{unreadCount}</span>
    </button>
  );
}
