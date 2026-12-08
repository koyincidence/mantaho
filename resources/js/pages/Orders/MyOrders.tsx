import { useEffect, useState } from 'react';
import type { CSSProperties, FormEvent } from 'react';
import { Link, router, useForm, usePage } from '@inertiajs/react';
import { Download, Eye, EyeOff, MessageCircle, Printer, X } from 'lucide-react';
import CustomerLayout from '../../Layouts/CustomerLayout';
import { COLORS, cardStyle, formatCurrency, orderCode, useCart } from '../../lib/storefront';
import type { OrderStatus } from '../../lib/storefront';
import OrderNotifications from '../../Components/OrderNotifications';
import type { AppNotification } from '../../Components/OrderNotifications';

type Fulfillment = 'pickup' | 'delivery';
type Payment = 'cash' | 'gcash';

interface OrderItem {
  id: number;
  product_id: number;
  product_size_id: number | null;
  flavor_id?: number | null;
  flavor?: string | null;
  quantity: number;
  price: number | string;
  product?: { name: string } | null;
}

interface AddonItem {
  id: number;
  name: string;
  price: number;
  quantity: number;
}

interface Order {
  id: number;
  pickup_name?: string | null;
  status: OrderStatus;
  fulfillment_type?: Fulfillment;
  delivery_address?: string | null;
  payment_method?: Payment;
  total_amount: number | string;
  order_date?: string | null;
  created_at?: string;
  items: OrderItem[];
  addons: AddonItem[];
}

type SharedProps = {
  auth?: { user?: { name?: string; email?: string } | null };
  flash?: { success?: string | null };
};

const STATUS_STYLES: Record<OrderStatus, { bg: string; text: string; label: string }> = {
  pending: { bg: '#fbe7c6', text: '#a86a10', label: 'Pending' },
  confirmed: { bg: '#e3ecfd', text: '#2354c9', label: 'Confirmed' },
  completed: { bg: '#dcf1e2', text: '#1f7a45', label: 'Completed' },
  cancelled: { bg: '#fbe0dc', text: '#c0392b', label: 'Cancelled' },
};

const PAYMENT_LABELS: Record<Payment, string> = {
  cash: 'Cash',
  gcash: 'GCash',
};

const inputStyle: CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '0.6rem 0.75rem',
  borderRadius: 10,
  border: `1px solid ${COLORS.line}`,
  background: '#fff6ea',
  fontSize: '0.86rem',
  color: COLORS.ink,
};

const thStyle: CSSProperties = {
  padding: '0.7rem 1rem',
  fontSize: '0.66rem',
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.06em',
  color: COLORS.muted,
  background: '#f8e8d0',
  whiteSpace: 'nowrap',
};

const tdStyle: CSSProperties = { padding: '0.85rem 1rem', borderTop: `1px solid ${COLORS.line}`, verticalAlign: 'middle' };

function orderDate(o: Order): Date {
  return new Date(o.order_date ?? o.created_at ?? '');
}

function dateLabel(o: Order): string {
  const d = orderDate(o);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function fullLabel(o: Order): string {
  const d = orderDate(o);
  if (Number.isNaN(d.getTime())) return '';
  return `${dateLabel(o)} · ${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
}

// Kasama ang flavor kung meron, hal. "Pure Soya (Ube)"
function itemName(i: OrderItem): string {
  const name = i.product?.name ?? 'Item';
  return i.flavor ? `${name} (${i.flavor})` : name;
}

// Kapareho ng cart key sa Orders/Create: size id + flavor id * 1,000,000
const FLAVOR_KEY = 1_000_000;

function addonsText(o: Order): string {
  return o.addons.map((a) => `${a.quantity}× ${a.name}`).join(' · ');
}

function itemsText(o: Order): string {
  const items = o.items.map((i) => `${i.quantity} ${itemName(i)}`).join(' · ');
  const addons = addonsText(o);
  return [items, addons].filter(Boolean).join(' + ') || '—';
}

function isDelivery(o: Order): boolean {
  return o.fulfillment_type === 'delivery';
}

function paymentLabel(o: Order): string {
  return PAYMENT_LABELS[o.payment_method ?? 'cash'];
}

function paymentNote(o: Order): string {
  if (o.payment_method === 'gcash') return 'Payment via GCash.';
  return isDelivery(o) ? 'Pay upon delivery.' : 'Pay upon pickup.';
}

function initials(name: string): string {
  return name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
}

function StatusPill({ status }: { status: OrderStatus }) {
  const s = STATUS_STYLES[status];
  return (
    <span style={{ display: 'inline-block', background: s.bg, color: s.text, borderRadius: 999, padding: '0.25rem 0.7rem', fontSize: '0.72rem', fontWeight: 700 }}>
      {s.label}
    </span>
  );
}

function SignInCard() {
  const [show, setShow] = useState(false);
  const form = useForm({ email: '', password: '', remember: false });

  function submit(e: FormEvent) {
    e.preventDefault();
    form.post('/login', { onFinish: () => form.reset('password') });
  }

  return (
    <aside style={{ ...cardStyle, padding: '1.4rem' }}>
      <h2 style={{ margin: 0, fontSize: '1.1rem', color: COLORS.title }}>Welcome back</h2>
      <p style={{ margin: '0.25rem 0 1.1rem', fontSize: '0.78rem', color: COLORS.muted }}>Use the email connected to your orders.</p>

      {form.errors.email && (
        <div
          role="alert"
          style={{
            background: '#fdf1ef',
            border: '1px solid #f3d9d4',
            color: COLORS.red,
            borderRadius: 10,
            padding: '0.6rem 0.8rem',
            fontSize: '0.78rem',
            marginBottom: '1rem',
          }}
        >
          {form.errors.email}
        </div>
      )}

      <form onSubmit={submit}>
        <label htmlFor="email" style={{ display: 'block', fontSize: '0.72rem', fontWeight: 600, color: COLORS.muted, marginBottom: 4 }}>
          Email address
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          value={form.data.email}
          onChange={(e) => form.setData('email', e.target.value)}
          placeholder="maria@email.com"
          style={inputStyle}
        />

        <label htmlFor="password" style={{ display: 'block', fontSize: '0.72rem', fontWeight: 600, color: COLORS.muted, margin: '0.9rem 0 4px' }}>
          Password
        </label>
        <div style={{ position: 'relative' }}>
          <input
            id="password"
            type={show ? 'text' : 'password'}
            autoComplete="current-password"
            value={form.data.password}
            onChange={(e) => form.setData('password', e.target.value)}
            style={{ ...inputStyle, paddingRight: '2.4rem' }}
          />
          <button
            type="button"
            aria-label={show ? 'Hide password' : 'Show password'}
            onClick={() => setShow((s) => !s)}
            style={{ position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)', width: 28, height: 28, border: 'none', background: 'transparent', color: COLORS.muted, display: 'grid', placeItems: 'center', cursor: 'pointer' }}
          >
            {show ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        </div>

        <div style={{ textAlign: 'right', margin: '0.4rem 0 1rem' }}>
          <Link href="/forgot-password" style={{ fontSize: '0.72rem', color: COLORS.brown, textDecoration: 'none', fontWeight: 600 }}>
            Forgot password?
          </Link>
        </div>

        <button
          type="submit"
          disabled={form.processing}
          style={{ width: '100%', padding: '0.75rem', borderRadius: 12, border: 'none', background: COLORS.accent, color: COLORS.accentInk, fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer', opacity: form.processing ? 0.6 : 1 }}
        >
          {form.processing ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      <div style={{ borderTop: `1px solid ${COLORS.line}`, marginTop: '1.1rem', paddingTop: '0.9rem', textAlign: 'center', fontSize: '0.76rem', color: COLORS.muted }}>
        New to Mantaho?{' '}
        <Link href="/register" style={{ color: COLORS.brown, fontWeight: 700, textDecoration: 'none' }}>
          Create an account
        </Link>
      </div>
    </aside>
  );
}

function ReceiptModal({ order, fallbackName, onClose }: { order: Order; fallbackName: string; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const delivery = isDelivery(order);

  const rows: [string, string][] = [
    ['Order', `#${orderCode(order.id)}`],
    ['Date', fullLabel(order)],
    [delivery ? 'Name' : 'Pickup name', order.pickup_name ?? fallbackName],
    ['Order type', delivery ? 'Delivery' : 'Pick-up'],
    ...(delivery ? ([['Address', order.delivery_address || '—']] as [string, string][]) : []),
    ['Payment', paymentLabel(order)],
    ['Status', STATUS_STYLES[order.status].label],
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Order receipt"
      onClick={onClose}
      style={{ position: 'fixed', inset: 0, background: 'rgba(43, 29, 18, 0.5)', display: 'grid', placeItems: 'center', padding: '1rem', zIndex: 50, overflowY: 'auto' }}
    >
      <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 380 }}>
        <div className="mm-receipt" style={{ background: '#fff', borderRadius: 20, padding: '1.6rem', boxShadow: '0 20px 50px rgba(43, 29, 18, 0.3)' }}>
          <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
            <img src="/images/mantaho-logo.png" alt="" style={{ width: 52, height: 52, borderRadius: '50%', objectFit: 'cover' }} />
            <div style={{ fontWeight: 800, fontSize: '1.2rem', color: COLORS.title, marginTop: 6 }}>Mantaho</div>
            <div style={{ fontSize: '0.7rem', color: COLORS.muted, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Official receipt</div>
          </div>

          <div style={{ borderTop: `1px dashed ${COLORS.line}`, borderBottom: `1px dashed ${COLORS.line}`, padding: '0.8rem 0', fontSize: '0.8rem', color: COLORS.ink, display: 'grid', gap: 4 }}>
            {rows.map(([k, v]) => (
              <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                <span style={{ color: COLORS.muted, flexShrink: 0 }}>{k}</span>
                <span style={{ fontWeight: k === 'Order' ? 700 : 500, textAlign: 'right', wordBreak: 'break-word' }}>{v}</span>
              </div>
            ))}
          </div>

          <div style={{ padding: '0.8rem 0', display: 'grid', gap: 8 }}>
            {order.items.map((i) => (
              <div key={i.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: '0.85rem' }}>
                <div>
                  <div style={{ color: COLORS.ink, fontWeight: 600 }}>{itemName(i)}</div>
                  <div style={{ color: COLORS.muted, fontSize: '0.74rem' }}>
                    {i.quantity} × {formatCurrency(Number(i.price), 2)}
                  </div>
                </div>
                <div style={{ fontWeight: 700, color: COLORS.ink }}>{formatCurrency(Number(i.price) * i.quantity, 2)}</div>
              </div>
            ))}
          </div>

          {order.addons.length > 0 && (
            <div style={{ padding: '0 0 0.8rem', display: 'grid', gap: 8 }}>
              {order.addons.map((a) => (
                <div key={`addon-${a.id}`} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: '0.85rem' }}>
                  <div>
                    <div style={{ color: COLORS.ink, fontWeight: 600 }}>+ {a.name}</div>
                    <div style={{ color: COLORS.muted, fontSize: '0.74rem' }}>
                      {a.quantity} × {formatCurrency(a.price, 2)}
                    </div>
                  </div>
                  <div style={{ fontWeight: 700, color: COLORS.ink }}>{formatCurrency(a.price * a.quantity, 2)}</div>
                </div>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderTop: `1px dashed ${COLORS.line}`, paddingTop: '0.8rem' }}>
            <span style={{ fontWeight: 600, color: COLORS.muted }}>Total</span>
            <span style={{ fontWeight: 800, fontSize: '1.4rem', color: COLORS.title }}>{formatCurrency(Number(order.total_amount), 2)}</span>
          </div>

          <p style={{ textAlign: 'center', fontSize: '0.75rem', color: COLORS.muted, margin: '1rem 0 0' }}>
            Salamat po! {paymentNote(order)}
          </p>
        </div>

        <div className="mm-no-print" style={{ display: 'flex', gap: '0.6rem', marginTop: '0.8rem' }}>
          <button
            type="button"
            onClick={() => window.print()}
            style={{ flex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.45rem', padding: '0.7rem', borderRadius: 12, border: 'none', background: COLORS.accent, color: COLORS.accentInk, fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer' }}
          >
            <Printer size={15} />
            Print / Save as PDF
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt"
            style={{ width: 44, borderRadius: 12, border: 'none', background: '#fff', color: COLORS.brown, display: 'grid', placeItems: 'center', cursor: 'pointer' }}
          >
            <X size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function MyOrders({ orders, notifications }: { orders: Order[]; notifications: AppNotification[] }) {
  const { auth, flash } = usePage<SharedProps>().props;
  const user = auth?.user ?? null;
  const cart = useCart();
  const [receipt, setReceipt] = useState<Order | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const spent = orders.filter((o) => o.status !== 'cancelled').reduce((sum, o) => sum + Number(o.total_amount), 0);

  function orderAgain() {
    const latest = orders[0];
    if (latest) {
      cart.replace(
        latest.items
          .filter((i) => i.product_size_id !== null)
          .map((i) => ({
            productId: (i.product_size_id as number) + (i.flavor_id ?? 0) * FLAVOR_KEY,
            quantity: i.quantity,
          })),
      );
    }
    router.visit('/menu');
  }

  // Puwede lang i-cancel habang Pending pa. Kapag na-confirm na ng shop, hindi na.
  function cancelOrder(o: Order) {
    if (!confirm(`I-cancel ang order ${orderCode(o.id)}?`)) return;

    router.patch(
      `/my-orders/${o.id}/cancel`,
      {},
      {
        preserveScroll: true,
        onStart: () => {
          setCancellingId(o.id);
          setCancelError(null);
        },
        onFinish: () => setCancellingId(null),
        onError: (errs) => setCancelError(Object.values(errs)[0] ?? 'Hindi ma-cancel ang order.'),
      },
    );
  }

  const columns: { label: string; align: 'left' | 'right' }[] = [
    { label: 'Order', align: 'left' },
    { label: 'Items', align: 'left' },
    { label: 'Total', align: 'right' },
    { label: 'Status', align: 'left' },
    { label: 'Receipt', align: 'left' },
    { label: 'Action', align: 'left' },
  ];

  return (
    <CustomerLayout>
      <style>{`
        .mh-grid { display: grid; grid-template-columns: 300px minmax(0, 1fr); gap: 1.4rem; align-items: start; }
        .mh-row:hover td { background: #fffaf2; }
        .mh-btn { transition: transform 0.15s ease, filter 0.15s ease; }
        .mh-btn:hover { transform: translateY(-1px); filter: brightness(1.05); }
        @media (max-width: 860px) { .mh-grid { grid-template-columns: 1fr; } }
        @media print {
          body * { visibility: hidden !important; }
          .mm-receipt, .mm-receipt * { visibility: visible !important; }
          .mm-receipt { position: absolute; left: 0; top: 0; width: 100%; box-shadow: none !important; border-radius: 0 !important; }
          .mm-no-print { display: none !important; }
        }
      `}</style>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
        <div>
          <div style={{ fontSize: '0.66rem', fontWeight: 700, color: COLORS.accent, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Customer account
          </div>
          <h1 style={{ margin: '0.25rem 0 0.3rem', fontSize: '1.9rem', fontWeight: 800, letterSpacing: '-0.02em', color: COLORS.title }}>
            Your taho, remembered.
          </h1>
          <p style={{ margin: 0, fontSize: '0.86rem', color: COLORS.muted }}>
            {user ? 'Review past orders and download your receipts.' : 'Sign in to review past orders and download your receipts.'}
          </p>
        </div>
        <a
          href="mailto:hello@mantaho.ph"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', color: COLORS.muted, textDecoration: 'none' }}
        >
          <MessageCircle size={14} />
          Need help? <strong style={{ color: COLORS.brown }}>Message Mantaho</strong>
        </a>
      </div>

      {flash?.success && (
        <div role="status" style={{ background: '#e8f6ec', color: COLORS.green, border: '1px solid #cfeadb', borderRadius: 14, padding: '0.75rem 1rem', fontSize: '0.86rem', fontWeight: 600, marginBottom: '1rem' }}>
          {flash.success}
        </div>
      )}

      {cancelError && (
        <div role="alert" style={{ background: '#fdf1ef', color: COLORS.red, border: '1px solid #f3d9d4', borderRadius: 14, padding: '0.75rem 1rem', fontSize: '0.86rem', fontWeight: 600, marginBottom: '1rem' }}>
          {cancelError}
        </div>
      )}

      <OrderNotifications notifications={notifications} />

      <div className="mh-grid">
        {user ? (
          <aside style={{ ...cardStyle, padding: '1.4rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.1rem' }}>
              <span style={{ width: 44, height: 44, borderRadius: '50%', background: `linear-gradient(135deg, ${COLORS.accent}, ${COLORS.brown})`, color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 700 }}>
                {initials(user.name ?? 'C')}
              </span>
              <div>
                <div style={{ fontSize: '0.74rem', color: COLORS.muted }}>Welcome back,</div>
                <div style={{ fontWeight: 700, color: COLORS.title }}>{user.name}</div>
              </div>
            </div>
            <div style={{ display: 'grid', gap: '0.55rem', marginBottom: '1.1rem' }}>
              {[
                { label: 'Total orders', value: String(orders.length) },
                { label: 'Total spent', value: formatCurrency(spent, 2) },
              ].map((s) => (
                <div key={s.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', background: COLORS.band, borderRadius: 12, padding: '0.7rem 0.9rem' }}>
                  <span style={{ fontSize: '0.78rem', color: COLORS.muted }}>{s.label}</span>
                  <span style={{ fontWeight: 700, color: COLORS.title }}>{s.value}</span>
                </div>
              ))}
            </div>
            <Link
              href="/logout"
              method="post"
              as="button"
              style={{ width: '100%', padding: '0.65rem', borderRadius: 12, border: `1px solid ${COLORS.line}`, background: '#fff', color: COLORS.red, fontWeight: 700, fontSize: '0.84rem', cursor: 'pointer' }}
            >
              Sign out
            </Link>
          </aside>
        ) : (
          <SignInCard />
        )}

        <section style={{ ...cardStyle, padding: '1.3rem 1.4rem', minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.1rem', color: COLORS.title }}>Past orders</h2>
              <div style={{ fontSize: '0.74rem', color: COLORS.muted, marginTop: 2 }}>
                {orders.length} recent {orders.length === 1 ? 'order' : 'orders'}
              </div>
            </div>
            <button
              type="button"
              className="mh-btn"
              onClick={orderAgain}
              style={{ padding: '0.55rem 1.1rem', borderRadius: 10, border: 'none', background: COLORS.mint, color: COLORS.mintInk, fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}
            >
              Order again
            </button>
          </div>

          {orders.length === 0 ? (
            <div style={{ border: '2px dashed #f0d9c0', borderRadius: 14, padding: '2.2rem 1rem', textAlign: 'center', color: COLORS.muted, fontSize: '0.86rem' }}>
              {user ? 'No orders yet. Your orders will show up here.' : 'Sign in to see your orders.'}
            </div>
          ) : (
            <div style={{ overflowX: 'auto', borderRadius: 14, border: `1px solid ${COLORS.line}` }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 680 }}>
                <thead>
                  <tr>
                    {columns.map((c) => (
                      <th key={c.label} style={{ ...thStyle, textAlign: c.align }}>
                        {c.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => {
                    const canReceipt = o.status === 'confirmed' || o.status === 'completed';
                    return (
                      <tr key={o.id} className="mh-row">
                        <td style={tdStyle}>
                          <div style={{ fontWeight: 700, color: COLORS.title, fontSize: '0.86rem' }}>{orderCode(o.id)}</div>
                          <div style={{ fontSize: '0.72rem', color: COLORS.muted, marginTop: 2 }}>{dateLabel(o)}</div>
                          <div style={{ fontSize: '0.7rem', color: COLORS.brown, fontWeight: 600, marginTop: 2 }}>
                            {isDelivery(o) ? 'Delivery' : 'Pick-up'} · {paymentLabel(o)}
                          </div>
                        </td>
                        <td style={{ ...tdStyle, fontSize: '0.82rem', color: COLORS.ink, maxWidth: 240 }}>
                          {itemsText(o)}
                          {isDelivery(o) && o.delivery_address && (
                            <div style={{ fontSize: '0.72rem', color: COLORS.muted, marginTop: 3, wordBreak: 'break-word' }}>
                              To: {o.delivery_address}
                            </div>
                          )}
                        </td>
                        <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 700, color: COLORS.title }}>
                          {formatCurrency(Number(o.total_amount), 2)}
                        </td>
                        <td style={tdStyle}>
                          <StatusPill status={o.status} />
                        </td>
                        <td style={tdStyle}>
                          {canReceipt ? (
                            <button
                              type="button"
                              className="mh-btn"
                              onClick={() => setReceipt(o)}
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.4rem 0.85rem', borderRadius: 999, border: `1.5px solid ${COLORS.brown}`, background: '#fff', color: COLORS.brown, fontWeight: 700, fontSize: '0.76rem', cursor: 'pointer' }}
                            >
                              <Download size={13} />
                              Receipt
                            </button>
                          ) : (
                            <span style={{ fontSize: '0.74rem', color: COLORS.muted }}>
                              {o.status === 'pending' ? 'After confirmation' : '—'}
                            </span>
                          )}
                        </td>
                        <td style={tdStyle}>
                          {o.status === 'pending' ? (
                            <button
                              type="button"
                              className="mh-btn"
                              disabled={cancellingId === o.id}
                              onClick={() => cancelOrder(o)}
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.4rem 0.85rem', borderRadius: 999, border: '1px solid #f3d9d4', background: '#fdf1ef', color: COLORS.red, fontWeight: 700, fontSize: '0.76rem', cursor: 'pointer', opacity: cancellingId === o.id ? 0.6 : 1 }}
                            >
                              <X size={13} />
                              {cancellingId === o.id ? 'Cancelling…' : 'Cancel'}
                            </button>
                          ) : (
                            <span style={{ fontSize: '0.74rem', color: COLORS.muted }}>—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {receipt && <ReceiptModal order={receipt} fallbackName={user?.name ?? 'Customer'} onClose={() => setReceipt(null)} />}
    </CustomerLayout>
  );
}