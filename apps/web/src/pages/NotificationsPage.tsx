import { Link } from 'react-router-dom';
import { apiGet, apiPatch } from '../services/api';
import { NotificationsResponse } from '../types';
import { useFetch } from '../hooks/useFetch';
import { useApp } from '../context/AppContext';
import { useToast } from '../components/Toast';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import EmptyState from '../components/EmptyState';
import DateText from '../components/DateText';
import StatusBadge from '../components/StatusBadge';

export default function NotificationsPage() {
  const { refreshNotifications } = useApp();
  const { showToast } = useToast();
  const { data, loading, error, reload } = useFetch(() => apiGet<NotificationsResponse>('/notifications'), []);

  async function markRead(id: string) {
    try {
      await apiPatch(`/notifications/${id}/read`);
      reload();
      refreshNotifications();
    } catch {
      showToast('Could not mark the notification as read', 'error');
    }
  }

  async function markAll() {
    try {
      await apiPatch('/notifications/read-all');
      reload();
      refreshNotifications();
    } catch {
      showToast('Could not mark all as read', 'error');
    }
  }

  if (loading) return <LoadingState />;
  if (error || !data) return <ErrorState message={error?.message || 'Could not load notifications.'} onRetry={reload} />;

  return (
    <div className='stack'>
      <div className='page-actions'>
        <span className='muted'>{data.unreadCount} unread</span>
        {data.unreadCount > 0 && (
          <button type='button' className='btn btn-ghost' onClick={() => void markAll()}>
            Mark all as read
          </button>
        )}
      </div>
      {data.items.length === 0 ? (
        <EmptyState title='No notifications yet' message='Low-stock alerts for your account will appear here.' />
      ) : (
        <div className='stack-tight'>
          {data.items.map((item) => (
            <article key={item.id} className={`panel notif-item${item.isRead ? '' : ' notif-unread'}`}>
              <div className='notif-head'>
                <div>
                  <h3>{item.title}</h3>
                  <p className='muted'>
                    <DateText value={item.createdAt} /> · {item.type === 'LOW_STOCK' ? 'Low stock' : 'System'}
                  </p>
                </div>
                <StatusBadge status={item.isRead ? 'READ' : 'NEW'} />
              </div>
              <p>{item.message}</p>
              <div className='notif-actions'>
                {item.link && <Link className='btn btn-ghost btn-sm' to={item.link}>Open</Link>}
                {!item.isRead && (
                  <button type='button' className='btn btn-ghost btn-sm' onClick={() => void markRead(item.id)}>
                    Mark as read
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
