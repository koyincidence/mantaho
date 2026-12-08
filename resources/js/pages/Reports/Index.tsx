import { useEffect, useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import { CalendarDays, ChevronLeft, ChevronRight, Download } from 'lucide-react';
import AppLayout from '../../Layouts/AppLayout';
import type { CSSProperties } from 'react';

type Period = 'daily' | 'weekly' | 'monthly' | 'custom';
type ChartMode = 'bar' | 'line';

interface ChartPoint {
    label: string; // x-axis label, e.g. day number or weekday
    value: number;
}

interface BreakdownItem {
    label: string;
    sublabel: string; // e.g. "1,284 cups" or "96 deliveries"
    percent: number;
    amount: number;
}

interface ReportsIndexProps {
    period: Period;
    selectedDate?: string; // YYYY-MM-DD, the date the report is anchored on
    startDate?: string; // YYYY-MM-DD, used when period = 'custom'
    endDate?: string; // YYYY-MM-DD, used when period = 'custom'
    dateRangeLabel: string; // e.g. "August 1–31, 2026"
    summary: {
        grossSales: number;
        grossSalesChangeLabel: string; // e.g. "↑ 12.4% vs last month"
        totalExpenses: number;
        expensesNote?: string;
        netKita: number;
        netKitaChangeLabel: string;
    };
    chartData: ChartPoint[];
    breakdown: BreakdownItem[];
}

// Same palette as Dashboard/Sales/Products
const COLORS = {
    brown: '#7a4424',
    brownDark: '#4f2a14',
    ink: '#2b1d12',
    muted: '#8a7a6c',
    line: '#f0a030',
    lineEnd: '#d9822b',
    grid: '#f0e2cc',
    bar: '#f0c070',
    barHighlight: '#6fb98f',
    green: '#1f7a45',
    greenBg: '#dcf1e2',
};

// Same card surface as Dashboard: 20px radius, soft border, lighter shadow
const cardStyle: CSSProperties = {
    background: '#fff',
    borderRadius: '20px',
    boxShadow: '0 2px 12px rgba(122, 68, 36, 0.07)',
    border: '1px solid rgba(240, 217, 192, 0.6)',
};

function formatCurrency(value: number): string {
    return `₱${Number(value).toLocaleString('en-PH', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

function toYMD(d: Date): string {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function parseYMD(ymd: string): Date {
    const [y, m, d] = ymd.split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1);
}

// Move the anchor date by one day, week, or month
function shiftDate(ymd: string, period: Period, dir: 1 | -1): string {
    const d = parseYMD(ymd);
    if (period === 'daily') d.setDate(d.getDate() + dir);
    else if (period === 'weekly') d.setDate(d.getDate() + 7 * dir);
    else if (period === 'monthly') {
        d.setDate(1); // avoid overflow, e.g. Mar 31 -> Feb 31
        d.setMonth(d.getMonth() + dir);
    }
    return toYMD(d);
}

function IncomeChart({ data, mode }: { data: ChartPoint[]; mode: ChartMode }) {
    const W = 760;
    const H = 300;
    const pad = { left: 16, right: 16, top: 16, bottom: 30 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;
    const max = Math.max(...data.map((d) => d.value), 1);

    const points = data.map((d, i) => ({
        x: data.length === 1 ? pad.left + plotW / 2 : pad.left + (i * plotW) / (data.length - 1),
        y: pad.top + plotH - (d.value / max) * plotH,
        ...d,
    }));

    const lastIndex = points.length - 1;
    const barWidth = Math.min(28, (plotW / data.length) * 0.55);

    return (
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }} role="img" aria-label="Income performance chart">
            {mode === 'bar' ? (
                points.map((p, i) => (
                    <g key={i} className="mt-bar">
                        <rect
                            x={p.x - barWidth / 2}
                            y={p.y}
                            width={barWidth}
                            height={pad.top + plotH - p.y}
                            rx={6}
                            fill={i === lastIndex ? COLORS.barHighlight : COLORS.bar}
                            style={{ transition: 'opacity 0.15s ease' }}
                        >
                            <title>{`${p.label}: ${formatCurrency(p.value)}`}</title>
                        </rect>
                    </g>
                ))
            ) : (
                <>
                    <path
                        d={points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ')}
                        fill="none"
                        stroke={COLORS.barHighlight}
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                    {points.map((p, i) => (
                        <circle key={i} cx={p.x} cy={p.y} r={4} fill="#fff" stroke={COLORS.barHighlight} strokeWidth="2.5">
                            <title>{`${p.label}: ${formatCurrency(p.value)}`}</title>
                        </circle>
                    ))}
                </>
            )}

            {points
                .filter((_, i) => i % Math.ceil(points.length / 12) === 0)
                .map((p, i) => (
                    <text key={i} x={p.x} y={H - 8} textAnchor="middle" fontSize="11" fontWeight="600" fill={COLORS.muted}>
                        {p.label}
                    </text>
                ))}
        </svg>
    );
}

export default function ReportsIndex({ period, selectedDate, startDate, endDate, dateRangeLabel, summary, chartData, breakdown }: ReportsIndexProps) {
    const [chartMode, setChartMode] = useState<ChartMode>('bar');
    const [date, setDate] = useState<string>(selectedDate ?? toYMD(new Date()));
    const [rangeOpen, setRangeOpen] = useState(false);
    const [from, setFrom] = useState<string>(startDate ?? selectedDate ?? toYMD(new Date()));
    const [to, setTo] = useState<string>(endDate ?? selectedDate ?? toYMD(new Date()));
    const rangeRef = useRef<HTMLDivElement>(null);

    const today = toYMD(new Date());
    const atLatest = shiftDate(date, period, 1) > today && date >= today;

    // Keep in sync when the server sends back the date it used
    useEffect(() => {
        if (selectedDate) setDate(selectedDate);
    }, [selectedDate]);

    useEffect(() => {
        if (startDate) setFrom(startDate);
        if (endDate) setTo(endDate);
    }, [startDate, endDate]);

    // Close the range popover when clicking outside or pressing Escape
    useEffect(() => {
        if (!rangeOpen) return;
        const onDown = (e: MouseEvent) => {
            if (rangeRef.current && !rangeRef.current.contains(e.target as Node)) setRangeOpen(false);
        };
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setRangeOpen(false);
        };
        document.addEventListener('mousedown', onDown);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('mousedown', onDown);
            document.removeEventListener('keydown', onKey);
        };
    }, [rangeOpen]);

    function load(nextPeriod: Period, nextDate: string) {
        router.get('/reports', { period: nextPeriod, date: nextDate }, { preserveScroll: true, preserveState: true });
    }

    function loadRange(f: string, t: string) {
        router.get('/reports', { period: 'custom', from: f, to: t }, { preserveScroll: true, preserveState: true });
    }

    function changePeriod(p: Period) {
        if (p === 'custom') {
            setRangeOpen(true);
            return;
        }
        load(p, date);
    }

    const rangeInvalid = !from || !to || from > to || to > today;

    function applyRange() {
        if (rangeInvalid) return;
        setRangeOpen(false);
        loadRange(from, to);
    }

    function presetRange(days: number) {
        const end = new Date();
        const start = new Date();
        start.setDate(end.getDate() - (days - 1));
        const f = toYMD(start);
        const t = toYMD(end);
        setFrom(f);
        setTo(t);
        setRangeOpen(false);
        loadRange(f, t);
    }

    function step(dir: 1 | -1) {
        let next = shiftDate(date, period, dir);
        if (next > today) next = today;
        setDate(next);
        load(period, next);
    }

    function exportReport() {
        window.location.href =
            period === 'custom'
                ? `/reports/export?period=custom&from=${from}&to=${to}`
                : `/reports/export?period=${period}&date=${date}`;
    }

    const periods: { key: Period; label: string }[] = [
        { key: 'daily', label: 'Daily' },
        { key: 'weekly', label: 'Weekly' },
        { key: 'monthly', label: 'Monthly' },
        { key: 'custom', label: 'Custom range' },
    ];

    const navBtn: CSSProperties = {
        width: 30,
        height: 30,
        borderRadius: '50%',
        border: `1px solid ${COLORS.grid}`,
        background: '#fff',
        color: COLORS.brown,
        display: 'grid',
        placeItems: 'center',
        cursor: 'pointer',
        padding: 0,
    };

    const rangeInput: CSSProperties = {
        display: 'block',
        width: '100%',
        marginTop: '0.25rem',
        padding: '0.4rem 0.5rem',
        borderRadius: '8px',
        border: `1px solid ${COLORS.grid}`,
        fontSize: '0.82rem',
        color: COLORS.ink,
        background: '#fff',
        boxSizing: 'border-box',
    };

    return (
        <AppLayout>
            <style>{`
                .mt-card { transition: transform 0.2s ease, box-shadow 0.2s ease; }
                .mt-card:hover { transform: translateY(-3px); box-shadow: 0 10px 28px rgba(122, 68, 36, 0.16); }
                .mt-tab:hover { color: ${COLORS.brown}; }
                .mt-mode:hover { opacity: 0.85; }
                .mt-export { transition: transform 0.2s ease, box-shadow 0.2s ease; }
                .mt-export:hover { transform: translateY(-2px); box-shadow: 0 8px 20px rgba(122, 68, 36, 0.22); }
                .mt-breakdown:hover { background: #fdf3e2; }
                .mt-bar rect:hover { opacity: 0.8; }
                .mt-nav:hover:not(:disabled) { background: #f7e6d3; }
                .mt-nav:disabled { opacity: 0.4; cursor: not-allowed; }
                .mt-datepill:hover { background: #fdf3e2; }
            `}</style>

            {/* Header */}
            <div style={{ marginBottom: '1.75rem' }}>
                <h1 style={{ margin: 0, fontSize: '1.7rem', fontWeight: 800, letterSpacing: '-0.02em', color: COLORS.ink }}>
                    Reports &amp; Income
                </h1>
            </div>

            {/* Period tabs + date picker */}
            <div
                style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.75rem',
                    background: '#fdf3e2',
                    border: `1px solid ${COLORS.grid}`,
                    borderRadius: '14px',
                    padding: '0.5rem 0.75rem',
                    marginBottom: '1.25rem',
                }}
            >
                <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                    {periods.map((p) => (
                        <button
                            key={p.key}
                            onClick={() => changePeriod(p.key)}
                            className="mt-tab"
                            style={{
                                padding: '0.4rem 1rem',
                                borderRadius: '8px',
                                border: 'none',
                                fontSize: '0.84rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                background: period === p.key ? '#fff' : 'transparent',
                                color: period === p.key ? COLORS.ink : COLORS.muted,
                                boxShadow: period === p.key ? '0 1px 4px rgba(122, 68, 36, 0.18)' : 'none',
                                transition: 'all 0.2s ease',
                            }}
                        >
                            {p.label}
                        </button>
                    ))}
                </div>

                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                    {period !== 'custom' && (
                        <button type="button" className="mt-nav" onClick={() => step(-1)} aria-label="Previous" title="Previous" style={navBtn}>
                            <ChevronLeft size={16} />
                        </button>
                    )}

                    <div ref={rangeRef} style={{ position: 'relative' }}>
                        <button
                            type="button"
                            className="mt-datepill"
                            onClick={() => setRangeOpen((o) => !o)}
                            aria-label="Pick a date range"
                            aria-expanded={rangeOpen}
                            style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.4rem',
                                fontSize: '0.84rem',
                                fontWeight: 700,
                                color: COLORS.ink,
                                background: '#fff',
                                border: `1px solid ${COLORS.grid}`,
                                borderRadius: '999px',
                                padding: '0.4rem 0.9rem',
                                cursor: 'pointer',
                                transition: 'background 0.2s ease',
                            }}
                        >
                            <CalendarDays size={14} />
                            {dateRangeLabel}
                        </button>

                        {rangeOpen && (
                            <div
                                role="dialog"
                                aria-label="Custom date range"
                                style={{
                                    position: 'absolute',
                                    right: 0,
                                    top: 'calc(100% + 8px)',
                                    zIndex: 30,
                                    width: 300,
                                    maxWidth: '90vw',
                                    ...cardStyle,
                                    padding: '1rem 1.1rem',
                                    boxShadow: '0 12px 32px rgba(122, 68, 36, 0.22)',
                                }}
                            >
                                <div style={{ fontSize: '0.9rem', fontWeight: 800, color: COLORS.ink, marginBottom: '0.7rem' }}>Custom range</div>

                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.8rem' }}>
                                    {[
                                        { label: 'Last 7 days', days: 7 },
                                        { label: 'Last 14 days', days: 14 },
                                        { label: 'Last 30 days', days: 30 },
                                    ].map((p) => (
                                        <button
                                            key={p.days}
                                            type="button"
                                            className="mt-datepill"
                                            onClick={() => presetRange(p.days)}
                                            style={{
                                                fontSize: '0.74rem',
                                                fontWeight: 700,
                                                color: COLORS.brown,
                                                background: '#fff',
                                                border: `1px solid ${COLORS.grid}`,
                                                borderRadius: '999px',
                                                padding: '0.25rem 0.65rem',
                                                cursor: 'pointer',
                                            }}
                                        >
                                            {p.label}
                                        </button>
                                    ))}
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                                    <label style={{ fontSize: '0.74rem', fontWeight: 700, color: COLORS.muted }}>
                                        From
                                        <input
                                            type="date"
                                            value={from}
                                            max={to && to < today ? to : today}
                                            onChange={(e) => setFrom(e.target.value)}
                                            style={rangeInput}
                                        />
                                    </label>
                                    <label style={{ fontSize: '0.74rem', fontWeight: 700, color: COLORS.muted }}>
                                        To
                                        <input
                                            type="date"
                                            value={to}
                                            min={from || undefined}
                                            max={today}
                                            onChange={(e) => setTo(e.target.value)}
                                            style={rangeInput}
                                        />
                                    </label>
                                </div>

                                {from && to && from > to && (
                                    <div style={{ fontSize: '0.74rem', fontWeight: 600, color: '#b3261e', marginTop: '0.5rem' }}>
                                        "From" must not be later than "To".
                                    </div>
                                )}

                                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.9rem' }}>
                                    <button
                                        type="button"
                                        onClick={() => setRangeOpen(false)}
                                        style={{
                                            padding: '0.45rem 0.9rem',
                                            borderRadius: '8px',
                                            border: `1px solid ${COLORS.grid}`,
                                            background: '#fff',
                                            color: COLORS.brown,
                                            fontWeight: 700,
                                            fontSize: '0.8rem',
                                            cursor: 'pointer',
                                        }}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="button"
                                        onClick={applyRange}
                                        disabled={rangeInvalid}
                                        style={{
                                            padding: '0.45rem 1rem',
                                            borderRadius: '8px',
                                            border: 'none',
                                            background: `linear-gradient(135deg, ${COLORS.line}, ${COLORS.lineEnd})`,
                                            color: '#fff',
                                            fontWeight: 700,
                                            fontSize: '0.8rem',
                                            cursor: rangeInvalid ? 'not-allowed' : 'pointer',
                                            opacity: rangeInvalid ? 0.5 : 1,
                                        }}
                                    >
                                        Apply
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    {period !== 'custom' && (
                        <button type="button" className="mt-nav" onClick={() => step(1)} disabled={atLatest} aria-label="Next" title="Next" style={navBtn}>
                            <ChevronRight size={16} />
                        </button>
                    )}
                </div>
            </div>

            {/* Summary cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.1rem', marginBottom: '1.5rem' }}>
                <div className="mt-card" style={{ ...cardStyle, padding: '1.25rem 1.4rem' }}>
                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: COLORS.ink }}>Gross sales</div>
                    <div style={{ fontSize: '2.1rem', fontWeight: 800, letterSpacing: '-0.02em', color: COLORS.ink, margin: '0.6rem 0 0.4rem' }}>
                        {formatCurrency(summary.grossSales)}
                    </div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 600, color: COLORS.green }}>{summary.grossSalesChangeLabel}</div>
                </div>
                <div className="mt-card" style={{ ...cardStyle, padding: '1.25rem 1.4rem' }}>
                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: COLORS.ink }}>Total expenses</div>
                    <div style={{ fontSize: '2.1rem', fontWeight: 800, letterSpacing: '-0.02em', color: COLORS.ink, margin: '0.6rem 0 0.4rem' }}>
                        {formatCurrency(summary.totalExpenses)}
                    </div>
                </div>
                <div
                    className="mt-card"
                    style={{
                        ...cardStyle,
                        background: `linear-gradient(135deg, ${COLORS.brown}, ${COLORS.brownDark})`,
                        border: 'none',
                        padding: '1.25rem 1.4rem',
                    }}
                >
                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'rgba(255, 255, 255, 0.9)' }}>Net kita</div>
                    <div style={{ fontSize: '2.1rem', fontWeight: 800, letterSpacing: '-0.02em', color: '#fff', margin: '0.6rem 0 0.4rem' }}>
                        {formatCurrency(summary.netKita)}
                    </div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'rgba(255, 255, 255, 0.85)' }}>{summary.netKitaChangeLabel}</div>
                </div>
            </div>

            {/* Chart + breakdown */}
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(260px, 1fr)', gap: '1.25rem', alignItems: 'start' }}>
                <div className="mt-card" style={{ ...cardStyle, padding: '1.4rem 1.6rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                        <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: COLORS.ink }}>Income performance</h2>
                        <div style={{ display: 'flex', background: '#f7e6d3', borderRadius: '8px', padding: '0.2rem' }}>
                            {(['bar', 'line'] as const).map((m) => (
                                <button
                                    key={m}
                                    onClick={() => setChartMode(m)}
                                    className="mt-mode"
                                    style={{
                                        padding: '0.3rem 0.8rem',
                                        borderRadius: '6px',
                                        border: 'none',
                                        fontSize: '0.8rem',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                        textTransform: 'capitalize',
                                        background: chartMode === m ? COLORS.brown : 'transparent',
                                        color: chartMode === m ? '#fff' : COLORS.brown,
                                        transition: 'all 0.2s ease',
                                    }}
                                >
                                    {m}
                                </button>
                            ))}
                        </div>
                    </div>

                    {chartData.length === 0 ? (
                        <div
                            style={{
                                border: `2px dashed ${COLORS.grid}`,
                                borderRadius: '16px',
                                padding: '2.5rem 1rem',
                                textAlign: 'center',
                                color: COLORS.muted,
                                fontSize: '0.9rem',
                                fontWeight: 600,
                            }}
                        >
                            No data.
                        </div>
                    ) : (
                        <IncomeChart data={chartData} mode={chartMode} />
                    )}
                </div>

                {/* Breakdown */}
                <div className="mt-card" style={{ ...cardStyle, padding: '1.4rem 1.6rem' }}>
                    <h2 style={{ margin: '0 0 1.1rem', fontSize: '1.2rem', fontWeight: 700, color: COLORS.ink }}>Income breakdown</h2>

                    {breakdown.map((item, i) => (
                        <div
                            key={item.label}
                            className="mt-breakdown"
                            style={{
                                padding: '0.6rem',
                                marginBottom: '0.9rem',
                                borderRadius: '10px',
                                borderBottom: i < breakdown.length - 1 ? `1px solid ${COLORS.grid}` : 'none',
                                transition: 'background 0.2s ease',
                            }}
                        >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                                <span style={{ fontSize: '0.9rem', fontWeight: 800, color: COLORS.ink }}>{item.label}</span>
                                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: COLORS.brown }}>{item.percent}%</span>
                            </div>
                            <div style={{ fontSize: '0.76rem', fontWeight: 600, color: COLORS.muted, margin: '0.15rem 0' }}>{item.sublabel}</div>
                            <div style={{ fontSize: '1rem', fontWeight: 800, color: COLORS.ink }}>{formatCurrency(item.amount)}</div>
                        </div>
                    ))}

                    <button
                        onClick={exportReport}
                        className="mt-export"
                        style={{
                            width: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '0.4rem',
                            padding: '0.75rem',
                            borderRadius: '10px',
                            border: 'none',
                            background: `linear-gradient(135deg, ${COLORS.line}, ${COLORS.lineEnd})`,
                            color: '#fff',
                            fontWeight: 700,
                            fontSize: '0.88rem',
                            cursor: 'pointer',
                            marginTop: '0.5rem',
                        }}
                    >
                        <Download size={15} />
                        Export
                    </button>
                </div>
            </div>
        </AppLayout>
    );
}