import { useEffect, useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import { Bell, CheckCircle2, X } from 'lucide-react';
import { COLORS } from '../lib/storefront';

export interface AppNotification {
  id: string;
  data: { order_id: number; code: string; message: string };
  created_at: string;
}

const POLL_MS = 20_000;

type Permission = NotificationPermission | 'unsupported';

export default function OrderNotifications({ notifications }: { notifications: AppNotification[] }) {
  // Mga notification na nakita na, para hindi mag-alert ulit ang browser sa mga dati
  const seen = useRef<Set<string>>(new Set(notifications.map((n) => n.id)));
  const [permission, setPermission] = useState<Permission>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported',
  );

  // Kusang nagre-refresh ng orders at notifications habang nakabukas ang page
  useEffect(() => {
    const timer = window.setInterval(() => {
      router.reload({ only: ['orders', 'notifications'] });
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, []);

  // Browser alert para sa bagong notification (kung pinayagan ng customer)
  useEffect(() => {
    notifications.forEach((n) => {
      if (seen.current.has(n.id)) return;
      seen.current.add(n.id);
      if (permission === 'granted') new Notification('Mantaho', { body: n.data.message });
    });
  }, [notifications, permission]);

  function dismiss(id: string) {
    router.post(`/notifications/${id}/read`, {}, { preserveScroll: true, only: ['notifications'] });
  }

  function dismissAll() {
    router.post('/notifications/read-all', {}, { preserveScroll: true, only: ['notifications'] });
  }

  function enableAlerts() {
    if (!('Notification' in window)) return;
    Notification.requestPermission().then(setPermission);
  }

  if (notifications.length === 0 && permission !== 'default') return null;

  return (
    <div style={{ display: 'grid', gap: '0.5rem', marginBottom: '1rem' }}>
      {notifications.map((n) => (
        <div
          key={n.id}
          role="status"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
            background: '#e8f6ec',
            color: COLORS.green,
            border: '1px solid #cfeadb',
            borderRadius: 14,
            padding: '0.7rem 0.9rem',
            fontSize: '0.86rem',
            fontWeight: 600,
          }}
        >
          <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
          <span style={{ flex: 1 }}>{n.data.message}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => dismiss(n.id)}
            style={{ width: 26, height: 26, border: 'none', background: 'transparent', color: COLORS.green, display: 'grid', placeItems: 'center', cursor: 'pointer' }}
          >
            <X size={15} />
          </button>
        </div>
      ))}

      <div style={{ display: 'flex', gap: '0.8rem', flexWrap: 'wrap', alignItems: 'center' }}>
        {notifications.length > 1 && (
          <button
            type="button"
            onClick={dismissAll}
            style={{ border: 'none', background: 'transparent', color: COLORS.muted, fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer', padding: 0 }}
          >
            Dismiss all
          </button>
        )}
        {permission === 'default' && (
          <button
            type="button"
            onClick={enableAlerts}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', border: 'none', background: 'transparent', color: COLORS.brown, fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer', padding: 0 }}
          >
            <Bell size={13} />
            Turn on alerts when my order is done
          </button>
        )}
      </div>
    </div>
  );
}