import AppLayout from '../../Layouts/AppLayout';
import { router, useForm, usePage } from '@inertiajs/react';
import { FormEvent, useState } from 'react';
import { CupSoda, Minus, Plus, Trash2 } from 'lucide-react';

interface Ingredient {
  id: number;
  name: string;
  unit: string;
  current_stock: number;
  starting_stock: number | null; // stock level at the last restock (or when created)
  low_stock_threshold: number;
  per_cup_quantity: number | null; // hal. straw = 1 kada cup
}

type Reason = 'damaged' | 'spilled' | 'expired' | 'other';

interface Adjustment {
  id: number;
  material: string;
  unit: string;
  quantity: number;
  reason: Reason;
  note: string | null;
  by: string | null;
  created_at: string | null;
}

interface IngredientsIndexProps {
  ingredients: Ingredient[];
  adjustments?: Adjustment[];
}

const REASON_LABELS: Record<Reason, string> = {
  damaged: 'Damaged',
  spilled: 'Spilled',
  expired: 'Expired',
  other: 'Other',
};

const COLORS = {
  brown: '#7a4424',
  ink: '#2b1d12',
  muted: '#8a7a6c',
  accent: '#f0a030',
  green: '#1f7a45',
  yellow: '#e0a020',
  red: '#c0392b',
};

const cardStyle = {
  background: '#fff',
  borderRadius: '16px',
  boxShadow: '0 2px 10px rgba(122, 68, 36, 0.08)',
};

// Restock payment validation (keep these in sync with IngredientController@restock)
const MIN_TOTAL_COST = 5; // pesos
const MIN_UNIT_COST = 0.5; // pesos per unit

function formatQty(value: number | string): string {
  return Number(value).toLocaleString('en-PH', { maximumFractionDigits: 2 });
}

function formatMoney(value: number): string {
  return `₱${value.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// How much of the starting stock is left (0-100)
function percentRemaining(ing: Ingredient): number {
  const current = Number(ing.current_stock);
  const base = Math.max(Number(ing.starting_stock ?? 0), current);
  if (base <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((current / base) * 100)));
}

// 25% or less = red, up to 50% = yellow, above that (up to 100%) = green
function barColor(pct: number): string {
  if (pct <= 25) return COLORS.red;
  if (pct <= 50) return COLORS.yellow;
  return COLORS.green;
}

function restockCostError(amount: string, cost: string, unit: string): string | null {
  const a = Number(amount);
  const c = Number(cost);
  if (!a || a <= 0 || cost === '') return null; // not filled in yet
  const minimum = Math.max(MIN_TOTAL_COST, a * MIN_UNIT_COST);
  if (c < minimum) {
    return `${formatMoney(c)} is too low for ${formatQty(a)} ${unit}. The minimum is ${formatMoney(minimum)}.`;
  }
  return null;
}

export default function IngredientsIndex({ ingredients, adjustments = [] }: IngredientsIndexProps) {
  const { errors: pageErrors, auth } = usePage<{
    errors: Record<string, string>;
    auth?: { user?: { role?: string } | null };
  }>().props;
  // Only the admin can delete items (the route is admin-only); staff can still restock
  const isAdmin = auth?.user?.role === 'admin';
  const [restocking, setRestocking] = useState<Ingredient | null>(null);
  const [reducing, setReducing] = useState<Ingredient | null>(null);

  const { data, setData, post, reset, processing } = useForm({
    name: '',
    unit: '',
    current_stock: '',
    low_stock_threshold: '',
    per_cup_quantity: '',
  });

  const restockForm = useForm({ amount: '', cost: '' });
  const reduceForm = useForm({ quantity: '', reason: 'damaged' as Reason, note: '' });

  const reduceQty = Number(reduceForm.data.quantity);
  const reduceTooMuch = reducing !== null && reduceQty > Number(reducing.current_stock);
  const canConfirmReduce = reduceQty > 0 && !reduceTooMuch && !reduceForm.processing;

  const costError = restocking
    ? restockCostError(restockForm.data.amount, restockForm.data.cost, restocking.unit)
    : null;
  const canConfirmRestock =
    Number(restockForm.data.amount) > 0 && Number(restockForm.data.cost) > 0 && !costError && !restockForm.processing;

  function handleAddSubmit(e: FormEvent) {
    e.preventDefault();
    post('/ingredients', { onSuccess: () => reset() });
  }

  function openRestock(ing: Ingredient) {
    setRestocking(ing);
    restockForm.setData({ amount: '', cost: '' });
    restockForm.clearErrors();
  }

  function handleRestockSubmit(e: FormEvent) {
    e.preventDefault();
    if (!restocking || !canConfirmRestock) return;
    restockForm.patch(`/ingredients/${restocking.id}/restock`, {
      preserveScroll: true,
      onSuccess: () => setRestocking(null),
    });
  }

  function openReduce(ing: Ingredient) {
    setReducing(ing);
    reduceForm.setData({ quantity: '', reason: 'damaged', note: '' });
    reduceForm.clearErrors();
  }

  function handleReduceSubmit(e: FormEvent) {
    e.preventDefault();
    if (!reducing || !canConfirmReduce) return;
    reduceForm.post(`/ingredients/${reducing.id}/reduce`, {
      preserveScroll: true,
      onSuccess: () => setReducing(null),
    });
  }

  function handleDeleteAdjustment(a: Adjustment) {
    if (
      confirm(
        `Delete this record (−${formatQty(a.quantity)} ${a.unit} of ${a.material})?\n\nThe quantity will be added back to the stock.`,
      )
    ) {
      router.delete(`/stock-adjustments/${a.id}`, { preserveScroll: true });
    }
  }

  function handleDelete(ing: Ingredient) {
    if (
      confirm(
        `Delete "${ing.name}"? It will also be removed from any product recipes that use it. This cannot be undone.`,
      )
    ) {
      router.delete(`/ingredients/${ing.id}`, { preserveScroll: true });
    }
  }

  const inputStyle = {
    width: '100%',
    padding: '0.6rem',
    borderRadius: '8px',
    border: '1px solid #eadfce',
    margin: '0.4rem 0 0.2rem',
    boxSizing: 'border-box' as const,
  };

  return (
    <AppLayout>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 800, letterSpacing: '-0.02em', color: COLORS.ink }}>Inventory</h1>
          <div style={{ fontSize: '0.85rem', color: COLORS.muted, marginTop: '0.3rem' }}>
            Keep today&apos;s <strong style={{ color: COLORS.ink }}>cups</strong> and supplies ready
          </div>
        </div>
      </div>

      {pageErrors?.delete && (
        <div
          role="alert"
          style={{
            ...cardStyle,
            padding: '0.8rem 1rem',
            marginBottom: '1rem',
            color: COLORS.red,
            background: '#fdf1ef',
            fontSize: '0.85rem',
            fontWeight: 600,
          }}
        >
          {pageErrors.delete}
        </div>
      )}

      <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: COLORS.ink, marginBottom: '0.25rem' }}>Stock overview</h2>
      <p style={{ fontSize: '0.82rem', color: COLORS.muted, marginBottom: '1rem' }}>
        Current stock <strong style={{ color: COLORS.ink }}>/</strong> starting stock for every item.
      </p>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '1rem',
          marginBottom: '1.5rem',
        }}
      >
        {ingredients.map((ing) => {
          const pct = percentRemaining(ing);
          const starting = Math.max(Number(ing.starting_stock ?? 0), Number(ing.current_stock));
          return (
            <div key={ing.id} style={{ ...cardStyle, padding: '1.25rem' }}>
              <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
                <span
                  style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '8px',
                    background: '#f7e6d3',
                    color: COLORS.brown,
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <CupSoda size={17} />
                </span>
                <div style={{ fontWeight: 700, color: COLORS.ink, fontSize: '1rem' }}>{ing.name}</div>
              </div>
              {ing.per_cup_quantity !== null && (
                <div style={{ marginTop: '0.45rem', fontSize: '0.72rem', fontWeight: 700, color: COLORS.brown }}>
                  Used {formatQty(ing.per_cup_quantity)} per cup
                </div>
              )}

              <div style={{ margin: '0.85rem 0 0.6rem', color: COLORS.ink }}>
                <span style={{ fontSize: '1.6rem', fontWeight: 800, letterSpacing: '-0.02em' }}>{formatQty(ing.current_stock)}</span>
                <span style={{ fontSize: '1rem', fontWeight: 600, color: COLORS.muted }}> / {formatQty(starting)} </span>
                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: COLORS.muted }}>{ing.unit}</span>
              </div>

              <div style={{ background: '#f0e4d0', borderRadius: '999px', height: '8px', marginBottom: '1rem' }}>
                <div
                  style={{
                    width: `${pct}%`,
                    height: '100%',
                    borderRadius: '999px',
                    background: barColor(pct),
                    transition: 'width 0.3s ease, background 0.3s ease',
                  }}
                />
              </div>

              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <button
                  onClick={() => openRestock(ing)}
                  style={{
                    flex: 1,
                    padding: '0.6rem',
                    background: '#f7e6d3',
                    border: 'none',
                    borderRadius: '10px',
                    color: COLORS.brown,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  + Restock
                </button>
                <button
                  onClick={() => openReduce(ing)}
                  title="Reduce stock (damaged, spilled, expired)"
                  style={{
                    flex: 1,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.25rem',
                    padding: '0.6rem',
                    background: '#fdf1ef',
                    border: '1px solid #f3d9d4',
                    borderRadius: '10px',
                    color: COLORS.red,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <Minus size={14} />
                  Damaged
                </button>
                {isAdmin && (
                <button
                  onClick={() => handleDelete(ing)}
                  aria-label={`Delete ${ing.name}`}
                  title="Delete"
                  style={{
                    width: '40px',
                    borderRadius: '10px',
                    border: '1px solid #f3d9d4',
                    background: '#fdf1ef',
                    color: COLORS.red,
                    display: 'grid',
                    placeItems: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <Trash2 size={15} />
                </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Restock modal */}
      {restocking && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.35)',
            display: 'grid',
            placeItems: 'center',
            zIndex: 50,
          }}
          onClick={() => setRestocking(null)}
        >
          <div style={{ ...cardStyle, padding: '1.5rem', width: '340px' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginTop: 0, fontSize: '1.1rem', fontWeight: 700, color: COLORS.ink }}>Restock {restocking.name}</h3>
            <form onSubmit={handleRestockSubmit}>
              <label style={{ fontSize: '0.8rem', fontWeight: 700, color: COLORS.ink }}>Amount to add ({restocking.unit})</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={restockForm.data.amount}
                onChange={(e) => restockForm.setData('amount', e.target.value)}
                style={inputStyle}
              />
              {restockForm.errors.amount && (
                <div style={{ color: COLORS.red, fontSize: '0.74rem', marginBottom: '0.4rem' }}>{restockForm.errors.amount}</div>
              )}

              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: COLORS.ink, marginTop: '0.7rem' }}>
                Total cost (₱) <span style={{ color: COLORS.red }}>*</span>
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                placeholder="How much did you pay?"
                value={restockForm.data.cost}
                onChange={(e) => restockForm.setData('cost', e.target.value)}
                style={{ ...inputStyle, border: `1px solid ${costError ? COLORS.red : '#eadfce'}` }}
              />
              {(costError || restockForm.errors.cost) && (
                <div style={{ color: COLORS.red, fontSize: '0.74rem', marginBottom: '0.4rem' }}>
                  {costError ?? restockForm.errors.cost}
                </div>
              )}
              <div style={{ fontSize: '0.72rem', color: COLORS.muted, margin: '0.2rem 0 1rem', lineHeight: 1.4 }}>
                Minimum {formatMoney(MIN_TOTAL_COST)} total and {formatMoney(MIN_UNIT_COST)} per {restocking.unit}. This is recorded automatically
                under <strong style={{ color: COLORS.ink }}>Expenses</strong> (Cups &amp; supplies) and shown on the Dashboard.
              </div>
              <button
                type="submit"
                disabled={!canConfirmRestock}
                style={{
                  width: '100%',
                  padding: '0.7rem',
                  background: COLORS.accent,
                  border: 'none',
                  borderRadius: '10px',
                  fontWeight: 700,
                  cursor: canConfirmRestock ? 'pointer' : 'not-allowed',
                  opacity: canConfirmRestock ? 1 : 0.55,
                }}
              >
                Confirm Restock
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Reduce (damaged) modal */}
      {reducing && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', display: 'grid', placeItems: 'center', zIndex: 50 }}
          onClick={() => setReducing(null)}
        >
          <div style={{ ...cardStyle, padding: '1.5rem', width: '340px' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginTop: 0, fontSize: '1.1rem', fontWeight: 700, color: COLORS.ink }}>
              Reduce {reducing.name}
            </h3>
            <p style={{ margin: '0 0 0.8rem', fontSize: '0.78rem', color: COLORS.muted, lineHeight: 1.45 }}>
              For damaged, spilled or expired stock. It is logged below and is <strong style={{ color: COLORS.ink }}>not</strong> added to
              Expenses, because it was already paid for when you restocked.
            </p>
            <form onSubmit={handleReduceSubmit}>
              <label style={{ fontSize: '0.8rem', fontWeight: 700, color: COLORS.ink }}>
                How many ({reducing.unit})? <span style={{ color: COLORS.muted, fontWeight: 600 }}>· {formatQty(reducing.current_stock)} left</span>
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                autoFocus
                value={reduceForm.data.quantity}
                onChange={(e) => reduceForm.setData('quantity', e.target.value)}
                style={{ ...inputStyle, border: `1px solid ${reduceTooMuch ? COLORS.red : '#eadfce'}` }}
              />
              {(reduceTooMuch || reduceForm.errors.quantity) && (
                <div style={{ color: COLORS.red, fontSize: '0.74rem', marginBottom: '0.4rem' }}>
                  {reduceForm.errors.quantity ?? `Only ${formatQty(reducing.current_stock)} ${reducing.unit} left.`}
                </div>
              )}

              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: COLORS.ink, marginTop: '0.7rem' }}>Reason</label>
              <select
                value={reduceForm.data.reason}
                onChange={(e) => reduceForm.setData('reason', e.target.value as Reason)}
                style={inputStyle}
              >
                {(Object.keys(REASON_LABELS) as Reason[]).map((r) => (
                  <option key={r} value={r}>
                    {REASON_LABELS[r]}
                  </option>
                ))}
              </select>

              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: COLORS.ink, marginTop: '0.7rem' }}>
                Note <span style={{ color: COLORS.muted, fontWeight: 600 }}>(optional)</span>
              </label>
              <input
                type="text"
                maxLength={255}
                placeholder="e.g. broke while cleaning"
                value={reduceForm.data.note}
                onChange={(e) => reduceForm.setData('note', e.target.value)}
                style={{ ...inputStyle, marginBottom: '1rem' }}
              />

              <button
                type="submit"
                disabled={!canConfirmReduce}
                style={{
                  width: '100%',
                  padding: '0.7rem',
                  background: COLORS.red,
                  color: '#fff',
                  border: 'none',
                  borderRadius: '10px',
                  fontWeight: 700,
                  cursor: canConfirmReduce ? 'pointer' : 'not-allowed',
                  opacity: canConfirmReduce ? 1 : 0.55,
                }}
              >
                Confirm
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Add new material */}
      <div style={{ ...cardStyle, padding: '1.5rem' }}>
        <h3 style={{ marginTop: 0, color: COLORS.ink, fontSize: '1.05rem', fontWeight: 700 }}>Add New Material</h3>
        <form onSubmit={handleAddSubmit} style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <input
            placeholder="Material (e.g. Straw)"
            value={data.name}
            onChange={(e) => setData('name', e.target.value)}
            style={{ padding: '0.6rem', borderRadius: '8px', border: '1px solid #eadfce', flex: '1 1 160px' }}
          />
          <input
            placeholder="Unit (e.g. pcs)"
            value={data.unit}
            onChange={(e) => setData('unit', e.target.value)}
            style={{ padding: '0.6rem', borderRadius: '8px', border: '1px solid #eadfce', width: '120px' }}
          />
          <input
            type="number"
            step="0.01"
            placeholder="Starting stock"
            value={data.current_stock}
            onChange={(e) => setData('current_stock', e.target.value)}
            style={{ padding: '0.6rem', borderRadius: '8px', border: '1px solid #eadfce', width: '130px' }}
          />
          <input
            type="number"
            step="0.01"
            placeholder="Low stock alert at"
            value={data.low_stock_threshold}
            onChange={(e) => setData('low_stock_threshold', e.target.value)}
            style={{ padding: '0.6rem', borderRadius: '8px', border: '1px solid #eadfce', width: '140px' }}
          />
          <input
            type="number"
            step="0.01"
            min="0"
            placeholder="Per cup (optional)"
            title="How many are used per cup, e.g. straw = 1. Leave blank if it is not used in every cup."
            value={data.per_cup_quantity}
            onChange={(e) => setData('per_cup_quantity', e.target.value)}
            style={{ padding: '0.6rem', borderRadius: '8px', border: '1px solid #eadfce', width: '140px' }}
          />
          <button
            type="submit"
            disabled={processing}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.6rem 1rem',
              background: COLORS.accent,
              border: 'none',
              borderRadius: '10px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <Plus size={16} />
            Add
          </button>
        </form>
        <p style={{ margin: '0.7rem 0 0', fontSize: '0.74rem', color: COLORS.muted, lineHeight: 1.45 }}>
          <strong style={{ color: COLORS.ink }}>Per cup</strong>: enter 1 for straws so they are deducted automatically for every cup sold, in any size.
          Leave cups blank (they are picked automatically by size).
        </p>
      </div>

      {/* Recent stock reductions */}
      <div style={{ ...cardStyle, padding: '1.5rem', marginTop: '1.5rem' }}>
        <h3 style={{ marginTop: 0, color: COLORS.ink, fontSize: '1.05rem', fontWeight: 700 }}>Recent stock reductions</h3>
        {adjustments.length === 0 ? (
          <div style={{ fontSize: '0.84rem', color: COLORS.muted }}>No stock reductions recorded yet.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 560 }}>
              <thead>
                <tr>
                  {['When', 'Material', 'Qty', 'Reason', 'Note', 'By', ...(isAdmin ? [''] : [])].map((h, i) => (
                    <th key={`${h}-${i}`} style={{ textAlign: 'left', padding: '0.5rem 0.6rem', fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em', color: COLORS.ink, background: '#fdf3e2' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {adjustments.map((a) => (
                  <tr key={a.id} style={{ borderTop: '1px solid #f0e2cc' }}>
                    <td style={{ padding: '0.55rem 0.6rem', fontSize: '0.8rem', color: COLORS.muted, whiteSpace: 'nowrap' }}>
                      {a.created_at
                        ? new Date(a.created_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
                        : '—'}
                    </td>
                    <td style={{ padding: '0.55rem 0.6rem', fontSize: '0.84rem', fontWeight: 700, color: COLORS.ink }}>{a.material}</td>
                    <td style={{ padding: '0.55rem 0.6rem', fontSize: '0.84rem', fontWeight: 700, color: COLORS.red }}>
                      −{formatQty(a.quantity)} {a.unit}
                    </td>
                    <td style={{ padding: '0.55rem 0.6rem', fontSize: '0.82rem', color: COLORS.ink }}>{REASON_LABELS[a.reason] ?? a.reason}</td>
                    <td style={{ padding: '0.55rem 0.6rem', fontSize: '0.8rem', color: COLORS.muted }}>{a.note ?? '—'}</td>
                    <td style={{ padding: '0.55rem 0.6rem', fontSize: '0.8rem', color: COLORS.muted }}>{a.by ?? '—'}</td>
                    {isAdmin && (
                      <td style={{ padding: '0.55rem 0.6rem', textAlign: 'right' }}>
                        <button
                          type="button"
                          onClick={() => handleDeleteAdjustment(a)}
                          aria-label="Delete record"
                          title="Delete record (adds the quantity back to stock)"
                          style={{
                            width: '30px',
                            height: '30px',
                            borderRadius: '8px',
                            border: '1px solid #f3d9d4',
                            background: '#fdf1ef',
                            color: COLORS.red,
                            display: 'inline-grid',
                            placeItems: 'center',
                            cursor: 'pointer',
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppLayout>
  );
}