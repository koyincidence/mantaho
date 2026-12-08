import { router, usePage } from '@inertiajs/react';
import { Bell, Wallet, Receipt, TrendingUp, CalendarDays, LogOut, ChevronDown, PackageOpen, PackagePlus, RefreshCcw } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import AppLayout from '../Layouts/AppLayout';

interface SummaryData {
  sales: number;
  expenses: number;
  income: number;
}

interface Ingredient {
  id: number;
  name: string;
  unit: string;
  current_stock: number;
  low_stock_threshold: number;
}

interface ActivityItem {
  id: number;
  type: 'ingredient_added' | 'ingredient_restocked' | string;
  message: string;
  created_at: string;
}

interface SalesTrendItem {
  sale_date: string;
  total: number;
}

interface DashboardProps {
  isAdmin: boolean;
  summary: {
    today: SummaryData;
    week?: SummaryData;
    month?: SummaryData;
  };
  lowStockIngredients: Ingredient[];
  activity?: ActivityItem[];
  salesTrend: SalesTrendItem[];
}

type SharedProps = { auth?: { user?: { name?: string } } };
type Period = 'today' | 'week' | 'month';

interface ChartPoint {
  key: string;
  date: Date;
  total: number;
}

const COLORS = {
  brown: '#7a4424',
  brownDark: '#4f2a14',
  ink: '#2b1d12',
  muted: '#8a7a6c',
  line: '#f0a030',
  lineEnd: '#d9822b',
  grid: '#f0e2cc',
  green: '#1f7a45',
  red: '#c0392b',
};

const cardStyle: CSSProperties = {
  background: '#fff',
  borderRadius: '20px',
  boxShadow: '0 2px 12px rgba(122, 68, 36, 0.07)',
  border: '1px solid rgba(240, 217, 192, 0.6)',
};

const PERIOD_LABELS: Record<Period, string> = {
  today: 'Today',
  week: 'This week',
  month: 'This month',
};

const PERIOD_PHRASES: Record<Period, string> = {
  today: 'today',
  week: 'this week',
  month: 'this month',
};

function formatCurrency(value: number): string {
  return `₱${Number(value).toLocaleString('en-PH', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

function greeting(hour: number): string {
  if (hour < 12) return 'Magandang umaga';
  if (hour < 13) return 'Magandang tanghali';
  if (hour < 18) return 'Magandang hapon';
  return 'Magandang gabi';
}

function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

function axisLabel(value: number): string {
  return value >= 1000 ? `₱${value / 1000}k` : `₱${value}`;
}

function buildScale(maxValue: number) {
  const steps = [500, 1000, 2000, 5000, 10000, 20000, 50000, 100000];
  const step = steps.find((s) => Math.ceil(maxValue / s) <= 4) ?? 100000;
  const top = Math.max(step, Math.ceil(maxValue / step) * step);
  const ticks: number[] = [];
  for (let v = 0; v <= top; v += step) ticks.push(v);
  return { top, ticks };
}

function toYMD(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${m}-${d}`;
}

// Always show the last 7 days, filling days without sales with 0
function buildSeries(trend: SalesTrendItem[]): ChartPoint[] {
  const totals = new Map<string, number>();
  trend.forEach((item) => totals.set(String(item.sale_date).slice(0, 10), Number(item.total)));

  const series: ChartPoint[] = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - i);
    const key = toYMD(date);
    series.push({ key, date, total: totals.get(key) ?? 0 });
  }
  return series;
}

function smoothPath(pts: { x: number; y: number }[]): string {
  let d = `M${pts[0].x},${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) {
    const p0 = pts[i - 1];
    const p1 = pts[i];
    const mx = (p0.x + p1.x) / 2;
    d += ` C${mx},${p0.y} ${mx},${p1.y} ${p1.x},${p1.y}`;
  }
  return d;
}

const W = 720;
const H = 280;
const PAD = { left: 56, right: 24, top: 20, bottom: 38 };

function SalesChart({ series }: { series: ChartPoint[] }) {
  const [active, setActive] = useState<number | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const baseY = PAD.top + plotH;
  const { top, ticks } = buildScale(Math.max(...series.map((s) => s.total), 0));

  const points = series.map((s, i) => ({
    ...s,
    x: PAD.left + (i * plotW) / (series.length - 1),
    y: PAD.top + plotH - (s.total / top) * plotH,
  }));

  const line = smoothPath(points);
  const area = `${line} L${points[points.length - 1].x},${baseY} L${points[0].x},${baseY} Z`;

  function handleMove(e: ReactPointerEvent<HTMLDivElement>) {
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = ((e.clientX - rect.left) / rect.width) * W;
    let nearest = 0;
    let best = Infinity;
    points.forEach((p, i) => {
      const dist = Math.abs(p.x - x);
      if (dist < best) {
        best = dist;
        nearest = i;
      }
    });
    setActive(nearest);
  }

  const activePoint = active !== null ? points[active] : null;
  const prevPoint = active !== null && active > 0 ? points[active - 1] : null;
  const change =
    activePoint && prevPoint && prevPoint.total > 0
      ? ((activePoint.total - prevPoint.total) / prevPoint.total) * 100
      : null;

  const leftPct = activePoint ? Math.min(88, Math.max(12, (activePoint.x / W) * 100)) : 0;
  const topPct = activePoint ? (activePoint.y / H) * 100 : 0;
  const flip = activePoint ? activePoint.y < H * 0.38 : false;

  return (
    <div
      ref={wrapRef}
      onPointerMove={handleMove}
      onPointerDown={handleMove}
      onPointerLeave={() => setActive(null)}
      style={{ position: 'relative', cursor: 'crosshair', touchAction: 'pan-y' }}
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        style={{ width: '100%', height: 'auto', display: 'block' }}
        role="img"
        aria-label="Line chart of sales for the last 7 days"
      >
        <defs>
          <linearGradient id="mtSalesArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={COLORS.line} stopOpacity="0.3" />
            <stop offset="100%" stopColor={COLORS.line} stopOpacity="0" />
          </linearGradient>
          <linearGradient id="mtSalesLine" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={COLORS.line} />
            <stop offset="100%" stopColor={COLORS.lineEnd} />
          </linearGradient>
        </defs>

        {ticks.map((t) => {
          const y = PAD.top + plotH - (t / top) * plotH;
          return (
            <g key={t}>
              <line
                x1={PAD.left}
                x2={W - PAD.right}
                y1={y}
                y2={y}
                stroke={COLORS.grid}
                strokeDasharray={t === 0 ? undefined : '3 5'}
              />
              <text x={PAD.left - 12} y={y + 4} textAnchor="end" fontSize="11" fontWeight="600" fill={COLORS.muted}>
                {axisLabel(t)}
              </text>
            </g>
          );
        })}

        <path d={area} fill="url(#mtSalesArea)" />
        <path
          d={line}
          fill="none"
          stroke="url(#mtSalesLine)"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {activePoint && (
          <line
            x1={activePoint.x}
            x2={activePoint.x}
            y1={PAD.top}
            y2={baseY}
            stroke={COLORS.line}
            strokeOpacity="0.7"
            strokeDasharray="4 4"
          />
        )}

        {points.map((p, i) => {
          const isActive = active === i;
          return (
            <g key={p.key}>
              {isActive && <circle cx={p.x} cy={p.y} r="11" fill={COLORS.line} fillOpacity="0.2" />}
              <circle
                cx={p.x}
                cy={p.y}
                r={isActive ? 5.5 : 3.5}
                fill="#fff"
                stroke={COLORS.line}
                strokeWidth={isActive ? 3 : 2.5}
                style={{ transition: 'r 0.15s ease' }}
              />
              <text
                x={p.x}
                y={H - 12}
                textAnchor="middle"
                fontSize="11"
                fontWeight={isActive ? 800 : 600}
                fill={isActive ? COLORS.brown : COLORS.muted}
              >
                {p.date.toLocaleDateString('en-US', { weekday: 'short' })}
              </text>
            </g>
          );
        })}
      </svg>

      {activePoint && (
        <div
          role="tooltip"
          style={{
            position: 'absolute',
            left: `${leftPct}%`,
            top: `${topPct}%`,
            transform: flip ? 'translate(-50%, 18px)' : 'translate(-50%, calc(-100% - 18px))',
            pointerEvents: 'none',
            background: COLORS.ink,
            color: '#fff',
            borderRadius: '12px',
            padding: '0.55rem 0.85rem',
            boxShadow: '0 8px 24px rgba(43, 29, 18, 0.28)',
            whiteSpace: 'nowrap',
            zIndex: 2,
          }}
        >
          <div style={{ fontSize: '0.68rem', opacity: 0.7 }}>
            {activePoint.date.toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'short',
              day: 'numeric',
            })}
          </div>
          <div style={{ fontSize: '1.05rem', fontWeight: 800, marginTop: '2px' }}>
            {formatCurrency(activePoint.total)}
          </div>
          {change !== null && (
            <div style={{ fontSize: '0.68rem', marginTop: '2px', color: change >= 0 ? '#7ee2a8' : '#ff9d8f' }}>
              {change >= 0 ? '↑' : '↓'} {Math.abs(change).toFixed(1)}% vs previous day
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface StatCard {
  label: string;
  value: number;
  note: string;
  noteColor: string;
  icon: LucideIcon;
  chipBg: string;
  chipColor: string;
  featured?: boolean;
}

function timeAgo(iso: string): string {
  const date = new Date(iso);
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'ngayon lang';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function loadSeenIds(key: string): number[] {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveSeenIds(key: string, ids: number[]) {
  try {
    localStorage.setItem(key, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

export default function Dashboard({ isAdmin, summary, lowStockIngredients, activity = [], salesTrend }: DashboardProps) {
  const { auth } = usePage<SharedProps>().props;
  const userName = auth?.user?.name ?? 'User';
  const [period, setPeriod] = useState<Period>('today');
  const [menu, setMenu] = useState<'bell' | 'profile' | null>(null);
  const headerRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on outside click / Esc
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) setMenu(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(null);
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  // Track which low-stock / activity notifications the user has already opened the bell for
  const [seenActivityIds, setSeenActivityIds] = useState<number[]>(() => loadSeenIds('mt-seen-activity'));
  const [seenLowStockIds, setSeenLowStockIds] = useState<number[]>(() => loadSeenIds('mt-seen-lowstock'));

  function markAllSeen() {
    const activityIds = activity.map((a) => a.id);
    const lowStockIds = lowStockIngredients.map((i) => i.id);
    setSeenActivityIds(activityIds);
    setSeenLowStockIds(lowStockIds);
    saveSeenIds('mt-seen-activity', activityIds);
    saveSeenIds('mt-seen-lowstock', lowStockIds);
  }

  // Staff can only ever see today's numbers
  const activePeriod: Period = isAdmin ? period : 'today';

  const now = new Date();
  const dateLabel = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  const series = buildSeries(salesTrend);
  const hasSales = series.some((s) => s.total > 0);
  const total7 = series.reduce((sum, s) => sum + s.total, 0);
  const avg7 = total7 / series.length;
  const best = series.reduce((a, b) => (b.total > a.total ? b : a), series[0]);

  const data = (summary[activePeriod] ?? summary.today) as SummaryData;
  const phrase = PERIOD_PHRASES[activePeriod];

  let salesNote = 'No sales yesterday to compare';
  let salesNoteColor = COLORS.muted;
  if (!isAdmin) {
    salesNote = '';
  } else if (activePeriod === 'today') {
    const yesterday = series[series.length - 2].total;
    if (yesterday > 0) {
      const diff = ((data.sales - yesterday) / yesterday) * 100;
      salesNote = `${diff >= 0 ? '↑' : '↓'} ${Math.abs(diff).toFixed(1)}% vs yesterday`;
      salesNoteColor = diff >= 0 ? COLORS.green : COLORS.red;
    }
  } else {
    salesNote = activePeriod === 'week' ? 'Since Monday' : 'Since the 1st of the month';
  }

  const expenseShare = data.sales > 0 ? (data.expenses / data.sales) * 100 : null;
  const margin = data.sales > 0 ? (data.income / data.sales) * 100 : null;

  const cards: StatCard[] = [
    {
      label: 'Total sales',
      value: data.sales,
      note: salesNote,
      noteColor: salesNoteColor,
      icon: Wallet,
      chipBg: '#fbe3b0',
      chipColor: '#a86a10',
    },
    {
      label: 'Total expenses',
      value: data.expenses,
      note: expenseShare === null ? `No sales ${phrase}` : `${expenseShare.toFixed(1)}% of sales ${phrase}`,
      noteColor: COLORS.muted,
      icon: Receipt,
      chipBg: '#f5e6d8',
      chipColor: COLORS.brown,
    },
    {
      label: 'Net income / Kita',
      value: data.income,
      note: margin === null ? `No sales ${phrase}` : `${margin.toFixed(1)}% margin`,
      noteColor: 'rgba(255, 255, 255, 0.85)',
      icon: TrendingUp,
      chipBg: 'rgba(255, 255, 255, 0.2)',
      chipColor: '#fff',
      featured: true,
    },
  ];

  // Staff: sales card lang
  const visibleCards = isAdmin ? cards : cards.slice(0, 1);

  const notifCount =
    activity.filter((a) => !seenActivityIds.includes(a.id)).length +
    lowStockIngredients.filter((i) => !seenLowStockIds.includes(i.id)).length;

  return (
    <AppLayout>
      <style>{`
        .mt-card { transition: transform 0.2s ease, box-shadow 0.2s ease; }
        .mt-card:hover { transform: translateY(-3px); box-shadow: 0 10px 28px rgba(122, 68, 36, 0.16); }
        .mt-seg:hover { color: ${COLORS.brown}; }
        .mt-bell:hover { background: #fdf1de; }
      `}</style>

      <div style={{ maxWidth: '1180px', margin: '0 auto' }}>
        {/* Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            flexWrap: 'wrap',
            marginBottom: '1.75rem',
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: '1.7rem', fontWeight: 800, letterSpacing: '-0.02em', color: COLORS.ink }}>
              {greeting(now.getHours())}, {userName}!
            </h1>
            <div style={{ fontSize: '0.85rem', color: COLORS.muted, marginTop: '0.3rem' }}>{dateLabel}</div>
          </div>

          <div ref={headerRef} style={{ display: 'flex', alignItems: 'center', gap: '0.9rem', position: 'relative' }}>
            {/* Notifications */}
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className="mt-bell"
                aria-label="Notifications"
                aria-expanded={menu === 'bell'}
                onClick={() => {
                  const opening = menu !== 'bell';
                  setMenu(opening ? 'bell' : null);
                  if (opening) markAllSeen();
                }}
                style={{
                  position: 'relative',
                  width: '40px',
                  height: '40px',
                  borderRadius: '12px',
                  border: '1px solid #f0d9c0',
                  background: menu === 'bell' ? '#fdf1de' : '#fff',
                  color: COLORS.brown,
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                  transition: 'background 0.2s ease',
                }}
              >
                <Bell size={17} />
                {notifCount > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: '-6px',
                      right: '-6px',
                      minWidth: '18px',
                      height: '18px',
                      padding: '0 4px',
                      borderRadius: '999px',
                      background: COLORS.red,
                      color: '#fff',
                      fontSize: '0.65rem',
                      fontWeight: 700,
                      display: 'grid',
                      placeItems: 'center',
                      border: '2px solid #fff',
                    }}
                  >
                    {notifCount > 9 ? '9+' : notifCount}
                  </span>
                )}
              </button>

              {menu === 'bell' && (
                <div
                  style={{
                    position: 'absolute',
                    right: 0,
                    top: '48px',
                    width: 'min(340px, 86vw)',
                    background: '#fff',
                    border: '1px solid #f0d9c0',
                    borderRadius: '16px',
                    boxShadow: '0 12px 32px rgba(43, 29, 18, 0.18)',
                    zIndex: 20,
                    overflow: 'hidden',
                  }}
                >
                  <div style={{ padding: '0.8rem 1rem', borderBottom: `1px solid ${COLORS.grid}`, fontWeight: 800, fontSize: '0.95rem', color: COLORS.ink }}>
                    Notifications
                  </div>
                  {lowStockIngredients.length === 0 && activity.length === 0 ? (
                    <div style={{ padding: '1.4rem 1rem', textAlign: 'center', fontSize: '0.85rem', fontWeight: 600, color: COLORS.muted }}>
                      Wala pang alerts.
                    </div>
                  ) : (
                    <div style={{ maxHeight: '360px', overflowY: 'auto' }}>
                      {lowStockIngredients.map((ing) => (
                        <button
                          key={`low-${ing.id}`}
                          type="button"
                          onClick={() => router.visit('/ingredients')}
                          style={{
                            width: '100%',
                            textAlign: 'left',
                            display: 'flex',
                            gap: '0.7rem',
                            alignItems: 'center',
                            padding: '0.7rem 1rem',
                            border: 'none',
                            borderBottom: `1px solid ${COLORS.grid}`,
                            background: '#fff',
                            cursor: 'pointer',
                          }}
                        >
                          <span style={{ width: '30px', height: '30px', borderRadius: '9px', background: '#fbe0dc', color: COLORS.red, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                            <PackageOpen size={15} />
                          </span>
                          <span style={{ flex: 1, minWidth: 0 }}>
                            <span style={{ display: 'block', fontSize: '0.87rem', fontWeight: 800, color: COLORS.ink }}>{ing.name}</span>
                            <span style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, color: COLORS.red }}>
                              {ing.current_stock} {ing.unit} left · alert at {ing.low_stock_threshold}
                            </span>
                          </span>
                        </button>
                      ))}

                      {activity.map((item) => {
                        const isAdd = item.type === 'ingredient_added';
                        const Icon = isAdd ? PackagePlus : RefreshCcw;
                        return (
                          <div
                            key={`activity-${item.id}`}
                            style={{
                              width: '100%',
                              display: 'flex',
                              gap: '0.7rem',
                              alignItems: 'center',
                              padding: '0.7rem 1rem',
                              borderBottom: `1px solid ${COLORS.grid}`,
                            }}
                          >
                            <span
                              style={{
                                width: '30px',
                                height: '30px',
                                borderRadius: '9px',
                                background: isAdd ? '#e8f6ec' : '#fdf1de',
                                color: isAdd ? COLORS.green : COLORS.brown,
                                display: 'grid',
                                placeItems: 'center',
                                flexShrink: 0,
                              }}
                            >
                              <Icon size={15} />
                            </span>
                            <span style={{ flex: 1, minWidth: 0 }}>
                              <span style={{ display: 'block', fontSize: '0.87rem', fontWeight: 700, color: COLORS.ink }}>
                                {item.message}
                              </span>
                              <span style={{ display: 'block', fontSize: '0.74rem', fontWeight: 600, color: COLORS.muted }}>
                                {timeAgo(item.created_at)}
                              </span>
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => router.visit('/ingredients')}
                    style={{ width: '100%', padding: '0.7rem', border: 'none', background: '#fdf3e2', color: COLORS.brown, fontWeight: 800, fontSize: '0.82rem', cursor: 'pointer' }}
                  >
                    Go to Inventory
                  </button>
                </div>
              )}
            </div>

            {/* Profile menu */}
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                aria-expanded={menu === 'profile'}
                onClick={() => setMenu(menu === 'profile' ? null : 'profile')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.65rem',
                  background: '#fff',
                  border: '1px solid #f0d9c0',
                  borderRadius: '999px',
                  padding: '0.3rem 0.8rem 0.3rem 0.3rem',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <div
                  style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '50%',
                    background: `linear-gradient(135deg, ${COLORS.line}, ${COLORS.brown})`,
                    color: '#fff',
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                  }}
                >
                  {initials(userName)}
                </div>
                <div style={{ lineHeight: 1.2 }}>
                  <div style={{ fontSize: '0.84rem', fontWeight: 700, color: COLORS.ink }}>{userName}</div>
                  <div style={{ fontSize: '0.7rem', fontWeight: 600, color: COLORS.muted }}>{isAdmin ? 'Vendor admin' : 'Staff'}</div>
                </div>
                <ChevronDown size={14} color={COLORS.muted} />
              </button>

              {menu === 'profile' && (
                <div
                  style={{
                    position: 'absolute',
                    right: 0,
                    top: '52px',
                    width: '220px',
                    background: '#fff',
                    border: '1px solid #f0d9c0',
                    borderRadius: '16px',
                    boxShadow: '0 12px 32px rgba(43, 29, 18, 0.18)',
                    zIndex: 20,
                    overflow: 'hidden',
                  }}
                >
                  <div style={{ padding: '0.8rem 1rem', borderBottom: `1px solid ${COLORS.grid}` }}>
                    <div style={{ fontWeight: 800, fontSize: '0.9rem', color: COLORS.ink }}>{userName}</div>
                    <div style={{ fontSize: '0.74rem', fontWeight: 600, color: COLORS.muted }}>{isAdmin ? 'Vendor admin' : 'Staff'}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => router.post('/logout')}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      padding: '0.75rem 1rem',
                      border: 'none',
                      background: '#fff',
                      color: COLORS.red,
                      fontWeight: 700,
                      fontSize: '0.86rem',
                      cursor: 'pointer',
                    }}
                  >
                    <LogOut size={15} /> Log out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Overview header + period toggle */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            flexWrap: 'wrap',
            marginBottom: '1rem',
          }}
        >
          <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: COLORS.ink }}>Overview</h2>
          {isAdmin && (
            <div style={{ display: 'inline-flex', background: '#f7e6d3', borderRadius: '999px', padding: '4px' }}>
              {(['today', 'week', 'month'] as Period[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  className="mt-seg"
                  onClick={() => setPeriod(p)}
                  style={{
                    border: 'none',
                    cursor: 'pointer',
                    padding: '0.38rem 1rem',
                    borderRadius: '999px',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    background: period === p ? '#fff' : 'transparent',
                    color: period === p ? COLORS.brown : COLORS.muted,
                    boxShadow: period === p ? '0 1px 4px rgba(122, 68, 36, 0.18)' : 'none',
                    transition: 'all 0.2s ease',
                  }}
                >
                  {PERIOD_LABELS[p]}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Summary cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '1.1rem',
            marginBottom: '1.5rem',
          }}
        >
          {visibleCards.map((card) => {
            const Icon = card.icon;
            const featured = card.featured;
            return (
              <div
                key={card.label}
                className="mt-card"
                style={{
                  ...cardStyle,
                  padding: '1.25rem 1.4rem',
                  ...(featured
                    ? {
                        background: `linear-gradient(135deg, ${COLORS.brown}, ${COLORS.brownDark})`,
                        border: 'none',
                        color: '#fff',
                      }
                    : {}),
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <span
                    style={{
                      fontSize: '0.85rem',
                      fontWeight: 700,
                      color: featured ? 'rgba(255, 255, 255, 0.9)' : COLORS.ink,
                    }}
                  >
                    {card.label}
                  </span>
                  <span
                    style={{
                      width: '34px',
                      height: '34px',
                      borderRadius: '10px',
                      background: card.chipBg,
                      color: card.chipColor,
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    <Icon size={16} />
                  </span>
                </div>
                <div
                  style={{
                    fontSize: '2.1rem',
                    fontWeight: 800,
                    letterSpacing: '-0.02em',
                    color: featured ? '#fff' : COLORS.ink,
                    margin: '0.6rem 0 0.4rem',
                  }}
                >
                  {formatCurrency(card.value)}
                </div>
                {card.note && (
                  <div style={{ fontSize: '0.78rem', fontWeight: 600, color: card.noteColor }}>{card.note}</div>
                )}
              </div>
            );
          })}
        </div>

        {/* Sales trend (admin only) */}
        {isAdmin && (
          <div style={{ ...cardStyle, padding: '1.4rem 1.6rem', marginBottom: '1.5rem' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '1rem',
                flexWrap: 'wrap',
                marginBottom: '1.1rem',
              }}
            >
              <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: COLORS.ink }}>Sales trend</h2>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  background: '#f7e6d3',
                  color: COLORS.brown,
                  borderRadius: '999px',
                  padding: '0.35rem 0.9rem',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  whiteSpace: 'nowrap',
                }}
              >
                <CalendarDays size={13} />
                Last 7 days
              </span>
            </div>

            {hasSales ? (
              <>
                <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
                  {[
                    { label: '7-day total', value: formatCurrency(total7) },
                    { label: 'Daily average', value: formatCurrency(Math.round(avg7)) },
                    {
                      label: 'Best day',
                      value: `${best.date.toLocaleDateString('en-US', { weekday: 'short' })} · ${formatCurrency(best.total)}`,
                    },
                  ].map((stat) => (
                    <div key={stat.label}>
                      <div style={{ fontSize: '0.76rem', fontWeight: 700, color: COLORS.muted }}>{stat.label}</div>
                      <div style={{ fontSize: '1.1rem', fontWeight: 800, color: COLORS.ink }}>{stat.value}</div>
                    </div>
                  ))}
                </div>
                <SalesChart series={series} />
              </>
            ) : (
              <div
                style={{
                  border: '2px dashed #f0d9c0',
                  borderRadius: '16px',
                  padding: '2.5rem 1rem',
                  textAlign: 'center',
                  color: COLORS.muted,
                  fontSize: '0.9rem',
                  fontWeight: 600,
                }}
              >
                No sales yet.
              </div>
            )}
          </div>
        )}

        {/* Low stock alerts */}
        <div style={{ ...cardStyle, padding: '1.4rem 1.6rem' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '0.9rem',
            }}
          >
            <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: COLORS.ink }}>Low stock alerts</h2>
            {lowStockIngredients.length > 0 && (
              <span
                style={{
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  padding: '0.25rem 0.7rem',
                  borderRadius: '999px',
                  background: '#fbe0dc',
                  color: COLORS.red,
                }}
              >
                {lowStockIngredients.length} need{lowStockIngredients.length === 1 ? 's' : ''} attention
              </span>
            )}
          </div>

          {lowStockIngredients.length === 0 ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.6rem',
                background: '#e8f6ec',
                color: COLORS.green,
                borderRadius: '12px',
                padding: '0.8rem 1rem',
                fontSize: '0.88rem',
                fontWeight: 700,
              }}
            >
              <span
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: COLORS.green,
                  flexShrink: 0,
                }}
              />
              All ingredients stocked.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {lowStockIngredients.map((ing) => {
                const pct =
                  ing.low_stock_threshold > 0
                    ? Math.min(100, (ing.current_stock / ing.low_stock_threshold) * 100)
                    : 0;
                return (
                  <div
                    key={ing.id}
                    style={{
                      background: '#fdf1ef',
                      border: '1px solid #f3d9d4',
                      borderRadius: '14px',
                      padding: '0.85rem 1rem',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'baseline',
                        gap: '1rem',
                        flexWrap: 'wrap',
                      }}
                    >
                      <span style={{ fontWeight: 800, color: COLORS.ink, fontSize: '0.95rem' }}>{ing.name}</span>
                      <span style={{ fontSize: '0.82rem', color: COLORS.red, fontWeight: 700 }}>
                        {ing.current_stock} {ing.unit} left
                      </span>
                    </div>
                    <div style={{ background: '#f3d9d4', borderRadius: '999px', height: '6px', margin: '0.55rem 0 0' }}>
                      <div
                        style={{
                          width: `${pct}%`,
                          height: '100%',
                          borderRadius: '999px',
                          background: COLORS.red,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}