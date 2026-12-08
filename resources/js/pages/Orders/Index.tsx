import { useEffect, useMemo, useState } from 'react';
import { router, usePage } from '@inertiajs/react';
import {
  Search,
  Coffee,
  Clock3,
  CheckCircle2,
  Wallet,
  CreditCard,
  Banknote,
  Check,
  X,
  Inbox,
  Store,
  Truck,
  MapPin,
  Eye,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import AppLayout from '../../Layouts/AppLayout';
import OnlineOrderingToggle from '../../Components/OnlineOrderingToggle';

type OrderStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';
type PaymentMethod = 'gcash' | 'card' | 'cash';
type Fulfillment = 'pickup' | 'delivery';
type FilterTab = 'all' | OrderStatus;

// Accepts both the raw data from OrderController and a pre-shaped payload
interface RawOrder {
  id: number;
  code?: string;
  customer_name?: string;
  customer?: { name?: string } | null;
  items_summary?: string;
  items?: { quantity: number; product?: { name: string; size?: string } | null }[];
  addons?: { name: string; quantity: number; price: number | string }[];
  total?: number | string;
  total_amount?: number | string;
  status: OrderStatus;
  fulfillment_type?: Fulfillment;
  delivery_address?: string | null;
  delivery_lat?: number | null;
  delivery_lng?: number | null;
  payment_method?: PaymentMethod;
  created_at?: string;
  order_date?: string;
}

interface Order {
  id: number;
  code: string;
  customer_name: string;
  items_summary: string;
  total: number;
  status: OrderStatus;
  fulfillment_type: Fulfillment;
  delivery_address: string | null;
  delivery_lat: number | null;
  delivery_lng: number | null;
  payment_method?: PaymentMethod;
  created_at: string;
}

interface Stats {
  new_orders: number;
  preparing: number;
  completed_today: number;
}

interface OrdersIndexProps {
  orders: RawOrder[];
  stats?: Stats;
  canToggleOnline?: boolean;
}

const COLORS = {
  brown: '#7a4424',
  brownDark: '#4f2a14',
  ink: '#2b1d12',
  muted: '#8a7a6c',
  line: '#f0e2cc',
  accent: '#f0a030',
  green: '#1f7a45',
  red: '#c0392b',
};

const STATUS_STYLES: Record<OrderStatus, { bg: string; text: string; dot: string; label: string }> = {
  pending: { bg: '#fbe7c6', text: '#a86a10', dot: '#d9901f', label: 'Pending' },
  confirmed: { bg: '#dcf1e2', text: '#1f7a45', dot: '#1f7a45', label: 'Confirmed' },
  completed: { bg: '#f1e6da', text: '#8a6a4a', dot: '#8a6a4a', label: 'Completed' },
  cancelled: { bg: '#fbe0dc', text: '#c0392b', dot: '#c0392b', label: 'Cancelled' },
};

const PAYMENT_STYLES: Record<PaymentMethod, { bg: string; text: string; icon: LucideIcon; label: string }> = {
  gcash: { bg: '#e3ecfd', text: '#2354c9', icon: Wallet, label: 'GCash' },
  card: { bg: '#eee7fb', text: '#6a3fc9', icon: CreditCard, label: 'Card' },
  cash: { bg: '#eaf3e5', text: '#4a7a2a', icon: Banknote, label: 'Cash' },
};

const FULFILLMENT_STYLES: Record<Fulfillment, { bg: string; text: string; icon: LucideIcon; label: string }> = {
  pickup: { bg: '#f7e6d3', text: COLORS.brown, icon: Store, label: 'Pick-up' },
  delivery: { bg: '#fbe3b0', text: '#a86a10', icon: Truck, label: 'Delivery' },
};

const PAGE_SIZE = 10;

const AVATAR_COLORS = ['#f2d9b0', '#d9e8d0', '#e0d3f0', '#f0cfd6', '#cfe3f0'];

const cardStyle: CSSProperties = {
  background: '#fff',
  borderRadius: '20px',
  boxShadow: '0 2px 12px rgba(122, 68, 36, 0.07)',
  border: '1px solid rgba(240, 217, 192, 0.6)',
};

const thStyle: CSSProperties = {
  textAlign: 'left',
  padding: '0.7rem 1rem',
  fontSize: '0.72rem',
  fontWeight: 800,
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  color: COLORS.ink,
  background: '#fdf6ea',
  whiteSpace: 'nowrap',
};

const tdStyle: CSSProperties = {
  padding: '0.9rem 1rem',
  borderTop: `1px solid ${COLORS.line}`,
  verticalAlign: 'middle',
  transition: 'background 0.15s ease',
};

function pageBtnStyle(active: boolean, disabled: boolean): CSSProperties {
  return {
    minWidth: 34,
    height: 34,
    padding: '0 0.55rem',
    borderRadius: '10px',
    border: active ? 'none' : `1px solid ${COLORS.line}`,
    background: active ? COLORS.brown : '#fff',
    color: active ? '#fff' : COLORS.brown,
    fontSize: '0.8rem',
    fontWeight: 700,
    display: 'inline-grid',
    placeItems: 'center',
    cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.45 : 1,
  };
}

function formatCurrency(value: number): string {
  return `₱${Number(value).toLocaleString('en-PH', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

function whenLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  if (d.toDateString() === new Date().toDateString()) return `Today · ${time}`;
  return `${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} · ${time}`;
}

function initials(name: string): string {
  return name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
}

function avatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function normalize(o: RawOrder): Order {
  const summary =
    o.items_summary ??
    (o.items ?? [])
      .map((i) => {
        const name = i.product?.name ?? 'Item';
        const size = i.product?.size ? ` (${i.product.size})` : '';
        return `${i.quantity}× ${name}${size}`;
      })
      .join('\n');

  // Add-ons of the order, with prices
  const addonText = (o.addons ?? [])
    .map((a) => `+ ${a.quantity}× ${a.name} (${formatCurrency(Number(a.price) * a.quantity)})`)
    .join('\n');

  return {
    id: o.id,
    code: o.code ?? `MT-${String(o.id).padStart(4, '0')}`,
    customer_name: o.customer_name ?? o.customer?.name ?? 'Guest',
    items_summary: [summary, addonText].filter(Boolean).join('\n') || '—',
    total: Number(o.total ?? o.total_amount ?? 0),
    status: o.status,
    fulfillment_type: o.fulfillment_type === 'delivery' ? 'delivery' : 'pickup',
    delivery_address: o.delivery_address ?? null,
    delivery_lat: o.delivery_lat != null ? Number(o.delivery_lat) : null,
    delivery_lng: o.delivery_lng != null ? Number(o.delivery_lng) : null,
    payment_method: o.payment_method,
    created_at: o.order_date ?? o.created_at ?? '',
  };
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '110px 1fr', gap: '0.6rem', padding: '0.55rem 0', borderTop: `1px solid ${COLORS.line}` }}>
      <div style={{ fontSize: '0.74rem', fontWeight: 700, color: COLORS.muted }}>{label}</div>
      <div style={{ fontSize: '0.86rem', fontWeight: 600, color: COLORS.ink }}>{children}</div>
    </div>
  );
}

function OrderDetails({
  order,
  busy,
  error,
  onClose,
  onAdvance,
  onCancel,
  onDelete,
}: {
  order: Order;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onAdvance: () => void;
  onCancel: () => void;
  onDelete?: () => void;
}) {
  const status = STATUS_STYLES[order.status];
  const payment = order.payment_method ? PAYMENT_STYLES[order.payment_method] : null;
  const PaymentIcon = payment?.icon;
  const fulfillment = FULFILLMENT_STYLES[order.fulfillment_type];
  const FulfillmentIcon = fulfillment.icon;
  const canAdvance = order.status === 'pending' || order.status === 'confirmed';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Order ${order.code}`}
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(43, 29, 18, 0.45)',
        display: 'grid',
        placeItems: 'center',
        padding: '1rem',
        zIndex: 60,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ ...cardStyle, width: '100%', maxWidth: 480, maxHeight: '90vh', overflowY: 'auto', padding: '1.3rem 1.4rem' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '0.9rem' }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.15rem', color: COLORS.ink }}>Order #{order.code}</div>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                marginTop: '0.4rem',
                background: status.bg,
                color: status.text,
                borderRadius: '999px',
                padding: '0.25rem 0.7rem',
                fontSize: '0.74rem',
                fontWeight: 700,
              }}
            >
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: status.dot, display: 'inline-block' }} />
              {status.label}
            </span>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            style={{ width: 32, height: 32, borderRadius: 10, border: 'none', background: '#f7e6d3', color: COLORS.brown, display: 'grid', placeItems: 'center', cursor: 'pointer' }}
          >
            <X size={16} />
          </button>
        </div>

        <DetailRow label="Customer">{order.customer_name}</DetailRow>
        <DetailRow label="Ordered">{whenLabel(order.created_at) || '—'}</DetailRow>
        <DetailRow label="Order type">
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              background: fulfillment.bg,
              color: fulfillment.text,
              borderRadius: '999px',
              padding: '0.25rem 0.7rem',
              fontSize: '0.74rem',
              fontWeight: 700,
            }}
          >
            <FulfillmentIcon size={12} />
            {fulfillment.label}
          </span>
        </DetailRow>
        {order.fulfillment_type === 'delivery' && (
          <DetailRow label="Address">
            <div style={{ wordBreak: 'break-word' }}>{order.delivery_address || 'No address'}</div>
            {order.delivery_lat !== null && order.delivery_lng !== null && (
              <a
                href={`https://www.google.com/maps?q=${order.delivery_lat},${order.delivery_lng}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', marginTop: '0.3rem', fontSize: '0.78rem', fontWeight: 700, color: COLORS.brown, textDecoration: 'none' }}
              >
                <MapPin size={12} />
                Open map
              </a>
            )}
          </DetailRow>
        )}
        <DetailRow label="Payment">
          {payment && PaymentIcon ? (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                background: payment.bg,
                color: payment.text,
                borderRadius: '999px',
                padding: '0.25rem 0.7rem',
                fontSize: '0.74rem',
                fontWeight: 700,
              }}
            >
              <PaymentIcon size={12} />
              {payment.label}
            </span>
          ) : (
            '—'
          )}
        </DetailRow>
        <DetailRow label="Items">
          <div style={{ whiteSpace: 'pre-line', lineHeight: 1.55 }}>{order.items_summary}</div>
        </DetailRow>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            borderTop: `1px solid ${COLORS.line}`,
            paddingTop: '0.7rem',
            marginTop: '0.1rem',
          }}
        >
          <span style={{ fontWeight: 700, color: COLORS.ink }}>Total</span>
          <span style={{ fontWeight: 800, fontSize: '1.4rem', color: COLORS.ink, letterSpacing: '-0.02em' }}>{formatCurrency(order.total)}</span>
        </div>

        {error && (
          <div
            role="alert"
            style={{ marginTop: '0.9rem', background: '#fdf1ef', border: '1px solid #f3d9d4', color: COLORS.red, borderRadius: 10, padding: '0.55rem 0.75rem', fontSize: '0.8rem', fontWeight: 600 }}
          >
            {error}
          </div>
        )}

        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1.1rem', flexWrap: 'wrap' }}>
          {canAdvance && (
            <button
              type="button"
              className="mo-btn"
              disabled={busy}
              onClick={onAdvance}
              style={{
                flex: 1,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.4rem',
                padding: '0.7rem 1rem',
                borderRadius: 12,
                border: 'none',
                background:
                  order.status === 'pending'
                    ? `linear-gradient(135deg, ${COLORS.brown}, ${COLORS.brownDark})`
                    : 'linear-gradient(135deg, #3a9a5c, #1f7a45)',
                color: '#fff',
                fontSize: '0.88rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Check size={15} />
              {order.status === 'pending' ? 'Confirm order' : 'Complete order'}
            </button>
          )}
          {order.status === 'pending' && (
            <button
              type="button"
              className="mo-btn"
              disabled={busy}
              onClick={onCancel}
              style={{ padding: '0.7rem 1rem', borderRadius: 12, border: '1px solid #f3d9d4', background: '#fdf1ef', color: COLORS.red, fontSize: '0.88rem', fontWeight: 700, cursor: 'pointer' }}
            >
              Cancel order
            </button>
          )}
          {!canAdvance && onDelete && (
            <button
              type="button"
              className="mo-btn"
              disabled={busy}
              onClick={onDelete}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.7rem 1rem', borderRadius: 12, border: '1px solid #f3d9d4', background: '#fdf1ef', color: COLORS.red, fontSize: '0.88rem', fontWeight: 700, cursor: 'pointer' }}
            >
              <Trash2 size={15} />
              Delete order
            </button>
          )}
          {!canAdvance && (
            <button
              type="button"
              className="mo-btn"
              onClick={onClose}
              style={{ flex: 1, padding: '0.7rem 1rem', borderRadius: 12, border: `1.5px solid ${COLORS.line}`, background: '#fff', color: COLORS.brown, fontSize: '0.88rem', fontWeight: 700, cursor: 'pointer' }}
            >
              Close
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function OrdersIndex({ orders, stats: statsProp, canToggleOnline = false }: OrdersIndexProps) {
  const onlineOrdering = usePage<{ onlineOrdering?: boolean }>().props.onlineOrdering !== false;

  const [tab, setTab] = useState<FilterTab>('all');
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [viewingId, setViewingId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const rows = useMemo(() => (orders ?? []).map(normalize), [orders]);
  const viewing = viewingId !== null ? (rows.find((r) => r.id === viewingId) ?? null) : null;

  // Close the details with Escape
  useEffect(() => {
    if (viewingId === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDetails();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewingId]);

  const counts = useMemo(
    () => ({
      all: rows.length,
      pending: rows.filter((o) => o.status === 'pending').length,
      confirmed: rows.filter((o) => o.status === 'confirmed').length,
      completed: rows.filter((o) => o.status === 'completed').length,
      cancelled: rows.filter((o) => o.status === 'cancelled').length,
    }),
    [rows],
  );

  const stats: Stats = useMemo(() => {
    if (statsProp) return statsProp;
    const today = new Date().toDateString();
    return {
      new_orders: counts.pending,
      preparing: counts.confirmed,
      completed_today: rows.filter(
        (r) => r.status === 'completed' && new Date(r.created_at).toDateString() === today,
      ).length,
    };
  }, [statsProp, counts, rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((o) => {
      const matchesTab = tab === 'all' || o.status === tab;
      const matchesQuery =
        q === '' ||
        o.code.toLowerCase().includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        o.items_summary.toLowerCase().includes(q) ||
        (o.delivery_address ?? '').toLowerCase().includes(q);
      return matchesTab && matchesQuery;
    });
  }, [rows, tab, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const paged = filtered.slice(pageStart, pageStart + PAGE_SIZE);

  // Page numbers to show: first, last, and the pages around the current one
  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (n) => n === 1 || n === totalPages || Math.abs(n - currentPage) <= 1,
  );

  function updateStatus(order: Order, status: OrderStatus) {
    router.patch(
      `/orders/${order.id}`,
      { status },
      {
        preserveScroll: true,
        onStart: () => {
          setBusyId(order.id);
          setActionError(null);
        },
        onFinish: () => setBusyId(null),
        // E.g. not enough cup stock on Complete: show the reason inside the details
        onError: (errs) => setActionError(Object.values(errs)[0] ?? 'The order could not be updated.'),
      },
    );
  }

  // Only finished orders (completed or cancelled) can be deleted
  function canDeleteOrder(order: Order): boolean {
    return canToggleOnline && (order.status === 'completed' || order.status === 'cancelled');
  }

  function deleteOrder(order: Order) {
    if (!confirm(`Delete order #${order.code}? This cannot be undone.`)) return;
    router.delete(`/orders/${order.id}`, {
      preserveScroll: true,
      onStart: () => {
        setBusyId(order.id);
        setActionError(null);
      },
      onSuccess: () => {
        if (viewingId === order.id) closeDetails();
      },
      onFinish: () => setBusyId(null),
      onError: (errs) => setActionError(Object.values(errs)[0] ?? 'The order could not be deleted.'),
    });
  }

  function openDetails(order: Order) {
    setActionError(null);
    setViewingId(order.id);
  }

  function closeDetails() {
    setViewingId(null);
    setActionError(null);
  }

  function advance(order: Order) {
    if (order.status === 'pending') updateStatus(order, 'confirmed');
    else if (order.status === 'confirmed') updateStatus(order, 'completed');
  }

  function cancel(order: Order) {
    if (confirm(`Cancel order #${order.code}?`)) updateStatus(order, 'cancelled');
  }

  const tabs: { key: FilterTab; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: counts.all },
    { key: 'pending', label: 'Pending', count: counts.pending },
    { key: 'confirmed', label: 'Confirmed', count: counts.confirmed },
    { key: 'completed', label: 'Completed', count: counts.completed },
    { key: 'cancelled', label: 'Cancelled', count: counts.cancelled },
  ];

  const statCards = [
    { label: 'New orders', value: stats.new_orders, icon: Coffee, bg: '#fbe3b0', color: '#a86a10' },
    { label: 'Preparing', value: stats.preparing, icon: Clock3, bg: '#dcf1e2', color: COLORS.green },
    { label: 'Completed today', value: stats.completed_today, icon: CheckCircle2, bg: '#f1e6da', color: '#8a6a4a' },
  ];

  const headers = ['Order', 'Customer', 'Total', 'Status', 'Actions'];

  return (
    <AppLayout>
      <style>{`
        @keyframes mo-pulse {
          0% { box-shadow: 0 0 0 0 rgba(217, 144, 31, 0.5); }
          70% { box-shadow: 0 0 0 6px rgba(217, 144, 31, 0); }
          100% { box-shadow: 0 0 0 0 rgba(217, 144, 31, 0); }
        }
        .mo-pulse { animation: mo-pulse 1.8s infinite; }
        @media (prefers-reduced-motion: reduce) { .mo-pulse { animation: none; } }
        .mo-stat { transition: transform 0.2s ease, box-shadow 0.2s ease; }
        .mo-stat:hover { transform: translateY(-3px); box-shadow: 0 10px 28px rgba(122, 68, 36, 0.14); }
        .mo-tab:hover { color: ${COLORS.brown}; }
        .mo-search:focus { border-color: ${COLORS.accent}; box-shadow: 0 0 0 3px rgba(240, 160, 48, 0.2); }
        .mo-row:hover td { background: #fffaf2; }
        .mo-btn { transition: transform 0.15s ease, filter 0.15s ease; }
        .mo-btn:hover:not(:disabled) { transform: translateY(-1px); filter: brightness(1.07); }
        .mo-btn:disabled { opacity: 0.6; cursor: wait; }
        .mo-icon-btn:hover:not(:disabled) { background: #fbe0dc; }
      `}</style>

      <div style={{ maxWidth: '1180px', margin: '0 auto' }}>
        {/* Header */}
        <div
          style={{
            marginBottom: '1.5rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '1rem',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: '1.7rem', fontWeight: 800, letterSpacing: '-0.02em', color: COLORS.ink }}>
              Online Orders
            </h1>
            <div style={{ fontSize: '0.85rem', color: COLORS.muted, marginTop: '0.3rem' }}>
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            </div>
          </div>
          {/* Admin: online ordering ON/OFF. Staff: status only */}
          <OnlineOrderingToggle enabled={onlineOrdering} canToggle={canToggleOnline} />
        </div>

        {/* Stat cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '1.1rem',
            marginBottom: '1.5rem',
          }}
        >
          {statCards.map((s) => {
            const Icon = s.icon;
            return (
              <div
                key={s.label}
                className="mo-stat"
                style={{
                  ...cardStyle,
                  padding: '1.1rem 1.3rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 700, color: COLORS.ink }}>{s.label}</div>
                  <div
                    style={{
                      fontSize: '2rem',
                      fontWeight: 800,
                      letterSpacing: '-0.02em',
                      color: COLORS.ink,
                      marginTop: '0.15rem',
                    }}
                  >
                    {s.value}
                  </div>
                </div>
                <span
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: '14px',
                    background: s.bg,
                    color: s.color,
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Icon size={20} />
                </span>
              </div>
            );
          })}
        </div>

        {/* Queue card */}
        <div style={{ ...cardStyle, padding: '1.4rem 1.6rem' }}>
          {/* Toolbar */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.9rem',
              flexWrap: 'wrap',
              marginBottom: '1.1rem',
            }}
          >
            <div
              style={{
                display: 'inline-flex',
                background: '#f7e6d3',
                borderRadius: '999px',
                padding: '4px',
                flexWrap: 'wrap',
              }}
            >
              {tabs.map((t) => {
                const active = tab === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    className="mo-tab"
                    onClick={() => {
                      setTab(t.key);
                      setPage(1);
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      border: 'none',
                      cursor: 'pointer',
                      padding: '0.4rem 0.9rem',
                      borderRadius: '999px',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      background: active ? '#fff' : 'transparent',
                      color: active ? COLORS.brown : COLORS.muted,
                      boxShadow: active ? '0 1px 4px rgba(122, 68, 36, 0.18)' : 'none',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    {t.label}
                    <span
                      style={{
                        minWidth: 20,
                        padding: '1px 6px',
                        borderRadius: '999px',
                        fontSize: '0.68rem',
                        textAlign: 'center',
                        background: active ? COLORS.brown : 'rgba(122, 68, 36, 0.12)',
                        color: active ? '#fff' : COLORS.brown,
                      }}
                    >
                      {t.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div style={{ position: 'relative' }}>
              <Search
                size={15}
                color={COLORS.muted}
                style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                className="mo-search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search"
                style={{
                  padding: '0.55rem 0.9rem 0.55rem 2.2rem',
                  borderRadius: '999px',
                  border: `1px solid ${COLORS.line}`,
                  background: '#fffdf9',
                  fontSize: '0.82rem',
                  outline: 'none',
                  minWidth: '200px',
                  transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
                }}
              />
            </div>
          </div>

          {/* Table */}
          <div style={{ overflowX: 'auto', borderRadius: '14px', border: `1px solid ${COLORS.line}` }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '640px' }}>
              <thead>
                <tr>
                  {headers.map((h) => (
                    <th key={h} style={thStyle}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={headers.length} style={{ padding: '2.5rem 1rem', textAlign: 'center' }}>
                      <div
                        style={{
                          width: 48,
                          height: 48,
                          margin: '0 auto 0.6rem',
                          borderRadius: '14px',
                          background: '#f7e6d3',
                          color: COLORS.brown,
                          display: 'grid',
                          placeItems: 'center',
                        }}
                      >
                        <Inbox size={22} />
                      </div>
                      <div style={{ fontWeight: 700, color: COLORS.ink, fontSize: '0.92rem' }}>No orders</div>
                    </td>
                  </tr>
                ) : (
                  paged.map((order) => {
                    const status = STATUS_STYLES[order.status];

                    return (
                      <tr key={order.id} className="mo-row">
                        <td style={tdStyle}>
                          <div style={{ fontWeight: 800, color: COLORS.ink, fontSize: '0.9rem' }}>#{order.code}</div>
                          <div style={{ fontSize: '0.72rem', color: COLORS.muted, marginTop: 2 }}>
                            {whenLabel(order.created_at)}
                          </div>
                        </td>

                        <td style={tdStyle}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                            <span
                              style={{
                                width: 32,
                                height: 32,
                                borderRadius: '50%',
                                background: avatarColor(order.customer_name),
                                display: 'grid',
                                placeItems: 'center',
                                fontSize: '0.7rem',
                                fontWeight: 700,
                                color: COLORS.ink,
                                flexShrink: 0,
                              }}
                            >
                              {initials(order.customer_name)}
                            </span>
                            <span style={{ fontSize: '0.88rem', fontWeight: 700, color: COLORS.ink }}>
                              {order.customer_name}
                            </span>
                          </div>
                        </td>

                        <td style={{ ...tdStyle, fontSize: '0.92rem', fontWeight: 800, color: COLORS.ink }}>
                          {formatCurrency(order.total)}
                        </td>

                        <td style={tdStyle}>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.4rem',
                              background: status.bg,
                              color: status.text,
                              borderRadius: '999px',
                              padding: '0.28rem 0.7rem',
                              fontSize: '0.74rem',
                              fontWeight: 700,
                            }}
                          >
                            <span
                              className={order.status === 'pending' ? 'mo-pulse' : undefined}
                              style={{
                                width: 7,
                                height: 7,
                                borderRadius: '50%',
                                background: status.dot,
                                display: 'inline-block',
                              }}
                            />
                            {status.label}
                          </span>
                        </td>

                        {/* View and Delete here; Confirm / Complete / Cancel are inside the details */}
                        <td style={tdStyle}>
                          <button
                            type="button"
                            className="mo-btn"
                            onClick={() => openDetails(order)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.35rem',
                              padding: '0.45rem 0.95rem',
                              borderRadius: '10px',
                              border: `1.5px solid ${COLORS.accent}`,
                              background: '#fff',
                              color: COLORS.brown,
                              fontSize: '0.8rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            <Eye size={14} />
                            View
                          </button>
                          {canDeleteOrder(order) && (
                            <button
                              type="button"
                              className="mo-btn mo-icon-btn"
                              aria-label={`Delete order ${order.code}`}
                              title="Delete order"
                              disabled={busyId === order.id}
                              onClick={() => deleteOrder(order)}
                              style={{
                                marginLeft: '0.4rem',
                                width: 34,
                                height: 34,
                                borderRadius: '10px',
                                border: '1px solid #f3d9d4',
                                background: '#fdf1ef',
                                color: COLORS.red,
                                display: 'inline-grid',
                                placeItems: 'center',
                                verticalAlign: 'middle',
                                cursor: 'pointer',
                              }}
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {filtered.length > 0 && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.8rem',
                flexWrap: 'wrap',
                marginTop: '1rem',
              }}
            >
              <div style={{ fontSize: '0.8rem', color: COLORS.muted, fontWeight: 600 }}>
                Showing {pageStart + 1}–{Math.min(pageStart + PAGE_SIZE, filtered.length)} of {filtered.length} orders
              </div>
              {totalPages > 1 && (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                  <button
                    type="button"
                    className="mo-btn"
                    aria-label="Previous page"
                    disabled={currentPage === 1}
                    onClick={() => setPage(currentPage - 1)}
                    style={pageBtnStyle(false, currentPage === 1)}
                  >
                    <ChevronLeft size={15} />
                  </button>
                  {pageNumbers.map((n, i) => (
                    <span key={n} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                      {i > 0 && n - pageNumbers[i - 1] > 1 && <span style={{ color: COLORS.muted }}>…</span>}
                      <button
                        type="button"
                        className="mo-btn"
                        aria-current={n === currentPage ? 'page' : undefined}
                        onClick={() => setPage(n)}
                        style={pageBtnStyle(n === currentPage, false)}
                      >
                        {n}
                      </button>
                    </span>
                  ))}
                  <button
                    type="button"
                    className="mo-btn"
                    aria-label="Next page"
                    disabled={currentPage === totalPages}
                    onClick={() => setPage(currentPage + 1)}
                    style={pageBtnStyle(false, currentPage === totalPages)}
                  >
                    <ChevronRight size={15} />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Order details: review the full order before confirming or completing */}
      {viewing && (
        <OrderDetails
          order={viewing}
          busy={busyId === viewing.id}
          error={actionError}
          onClose={closeDetails}
          onAdvance={() => advance(viewing)}
          onCancel={() => cancel(viewing)}
          onDelete={canDeleteOrder(viewing) ? () => deleteOrder(viewing) : undefined}
        />
      )}
    </AppLayout>
  );
}