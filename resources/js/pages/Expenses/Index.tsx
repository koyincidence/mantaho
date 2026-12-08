import { useMemo, useState } from 'react';
import type { CSSProperties, FormEvent } from 'react';
import { router, useForm, usePage } from '@inertiajs/react';
import { CalendarDays, CalendarRange, ChevronLeft, ChevronRight, Pencil, Plus, Receipt, Search, Trash2, TrendingDown, X, PackageOpen } from 'lucide-react';
import AppLayout from '../../Layouts/AppLayout';

interface Expense {
    id: number;
    description: string;
    category: string;
    amount: number;
    expense_date: string; // YYYY-MM-DD
    from_restock: boolean;
}

interface CategoryTotal {
    category: string;
    total: number;
    percent: number;
}

interface ExpensesIndexProps {
    expenses: Expense[];
    categories: string[];
    summary: {
        today: number;
        week: number;
        month: number;
        by_category: CategoryTotal[];
    };
}

type SharedProps = { flash?: { success?: string | null } };

const COLORS = {
    brown: '#7a4424',
    brownDark: '#4f2a14',
    ink: '#2b1d12',
    muted: '#8a7a6c',
    line: '#f0e2cc',
    accent: '#f0a030',
    accentEnd: '#d9822b',
    green: '#1f7a45',
    red: '#c0392b',
};

const CATEGORY_COLORS: Record<string, { bg: string; text: string; bar: string }> = {
    Ingredients: { bg: '#dcf1e2', text: '#1f7a45', bar: '#6fb98f' },
    'Cups & supplies': { bg: '#e3ecfd', text: '#2354c9', bar: '#7da2ef' },
    Delivery: { bg: '#fbe3b0', text: '#a86a10', bar: '#f0c070' },
    Utilities: { bg: '#eee7fb', text: '#6a3fc9', bar: '#a98be6' },
    Rent: { bg: '#fbe0dc', text: '#c0392b', bar: '#e58a7e' },
    Salary: { bg: '#f7e6d3', text: '#7a4424', bar: '#c9955f' },
    Others: { bg: '#f1e6da', text: '#8a6a4a', bar: '#c9b49c' },
};

const cardStyle: CSSProperties = {
    background: '#fff',
    borderRadius: '20px',
    boxShadow: '0 2px 12px rgba(122, 68, 36, 0.07)',
    border: '1px solid rgba(240, 217, 192, 0.6)',
};

const labelStyle: CSSProperties = {
    display: 'block',
    fontSize: '0.8rem',
    fontWeight: 700,
    color: COLORS.ink,
    margin: '0.85rem 0 0.3rem',
};

const fieldStyle: CSSProperties = {
    width: '100%',
    boxSizing: 'border-box',
    padding: '0.6rem 0.75rem',
    borderRadius: '10px',
    border: `1px solid ${COLORS.line}`,
    background: '#fdf6ea',
    fontSize: '0.88rem',
    fontFamily: 'inherit',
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

const PAGE_SIZE = 10;

function pageBtnStyle(active: boolean, disabled: boolean): CSSProperties {
    return {
        minWidth: 32,
        height: 32,
        padding: '0 0.5rem',
        borderRadius: 8,
        border: `1px solid ${active ? COLORS.brown : COLORS.line}`,
        background: active ? COLORS.brown : '#fff',
        color: active ? '#fff' : COLORS.ink,
        fontSize: '0.8rem',
        fontWeight: 700,
        display: 'inline-grid',
        placeItems: 'center',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.45 : 1,
    };
}

const tdStyle: CSSProperties = { padding: '0.8rem 1rem', borderTop: `1px solid ${COLORS.line}`, verticalAlign: 'middle' };

function formatCurrency(value: number): string {
    return `₱${Number(value).toLocaleString('en-PH', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

function todayYMD(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function dateLabel(ymd: string): string {
    const d = new Date(`${ymd}T00:00:00`);
    return Number.isNaN(d.getTime()) ? ymd : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function categoryStyle(name: string) {
    return CATEGORY_COLORS[name] ?? CATEGORY_COLORS.Others;
}

export default function ExpensesIndex({ expenses, categories, summary }: ExpensesIndexProps) {
    const { flash } = usePage<SharedProps>().props;
    const [editingId, setEditingId] = useState<number | null>(null);
    const [filter, setFilter] = useState<string>('All');
    const [query, setQuery] = useState('');
    const [page, setPage] = useState(1);

    const form = useForm({
        description: '',
        category: categories[0] ?? 'Ingredients',
        amount: '',
        expense_date: todayYMD(),
    });

    function resetForm() {
        setEditingId(null);
        form.setData({ description: '', category: categories[0] ?? 'Ingredients', amount: '', expense_date: todayYMD() });
        form.clearErrors();
    }

    function startEdit(e: Expense) {
        setEditingId(e.id);
        form.setData({
            description: e.description,
            category: e.category,
            amount: String(e.amount),
            expense_date: e.expense_date,
        });
        form.clearErrors();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function submit(ev: FormEvent) {
        ev.preventDefault();
        const options = { preserveScroll: true, onSuccess: () => resetForm() };
        if (editingId !== null) {
            form.put(`/expenses/${editingId}`, options);
        } else {
            form.post('/expenses', options);
        }
    }

    function remove(e: Expense) {
        const extra = e.from_restock ? '\n\nNote: the stock of the material will not change when this is deleted.' : '';
        if (confirm(`Delete "${e.description}" (${formatCurrency(e.amount)})?${extra}`)) {
            router.delete(`/expenses/${e.id}`, { preserveScroll: true });
        }
    }

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        return expenses.filter(
            (e) =>
                (filter === 'All' || e.category === filter) &&
                (q === '' || e.description.toLowerCase().includes(q) || e.category.toLowerCase().includes(q)),
        );
    }, [expenses, filter, query]);

    const filteredTotal = filtered.reduce((sum, e) => sum + e.amount, 0);

    // Pagination (10 per page). The page is clamped, so deleting the last item of a page never leaves an empty page.
    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    const currentPage = Math.min(page, totalPages);
    const pageStart = (currentPage - 1) * PAGE_SIZE;
    const paged = filtered.slice(pageStart, pageStart + PAGE_SIZE);

    // Page numbers to show: first, last and the ones next to the current page (with '…' in between)
    const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
        (n) => n === 1 || n === totalPages || Math.abs(n - currentPage) <= 1,
    );

    const statCards = [
        { label: 'Today', value: summary.today, icon: Receipt, bg: '#fbe3b0', color: '#a86a10' },
        { label: 'This week', value: summary.week, icon: CalendarRange, bg: '#dcf1e2', color: COLORS.green },
        { label: 'This month', value: summary.month, icon: CalendarDays, bg: '#f7e6d3', color: COLORS.brown },
    ];

    return (
        <AppLayout>
            <style>{`
                .ex-stat { transition: transform 0.2s ease, box-shadow 0.2s ease; }
                .ex-stat:hover { transform: translateY(-3px); box-shadow: 0 10px 28px rgba(122, 68, 36, 0.14); }
                .ex-field:focus { outline: none; border-color: ${COLORS.accent}; box-shadow: 0 0 0 3px rgba(240, 160, 48, 0.2); }
                .ex-row:hover td { background: #fffaf2; }
                .ex-btn { transition: transform 0.15s ease, filter 0.15s ease; }
                .ex-btn:hover:not(:disabled) { transform: translateY(-1px); filter: brightness(1.06); }
                .ex-btn:disabled { opacity: 0.6; cursor: not-allowed; }
                .ex-icon:hover { background: #f7e6d3; }
                .ex-icon-del:hover { background: #fbe0dc; }
                .ex-chip:hover { color: ${COLORS.brown}; }
                @media (max-width: 900px) { .ex-grid { grid-template-columns: 1fr !important; } }
            `}</style>

            <div style={{ maxWidth: '1180px', margin: '0 auto' }}>
                {/* Header */}
                <div style={{ marginBottom: '1.5rem' }}>
                    <h1 style={{ margin: 0, fontSize: '1.7rem', fontWeight: 800, letterSpacing: '-0.02em', color: COLORS.ink }}>Expenses</h1>
                </div>

                {flash?.success && (
                    <div
                        role="status"
                        style={{ background: '#e8f6ec', color: COLORS.green, border: '1px solid #cfeadb', borderRadius: 14, padding: '0.7rem 1rem', fontSize: '0.86rem', fontWeight: 700, marginBottom: '1rem' }}
                    >
                        {flash.success}
                    </div>
                )}

                {/* Stat cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.1rem', marginBottom: '1.5rem' }}>
                    {statCards.map((s) => {
                        const Icon = s.icon;
                        return (
                            <div key={s.label} className="ex-stat" style={{ ...cardStyle, padding: '1.1rem 1.3rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div>
                                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: COLORS.ink }}>{s.label}</div>
                                    <div style={{ fontSize: '1.9rem', fontWeight: 800, letterSpacing: '-0.02em', color: COLORS.ink, marginTop: '0.15rem' }}>
                                        {formatCurrency(s.value)}
                                    </div>
                                </div>
                                <span style={{ width: 44, height: 44, borderRadius: 14, background: s.bg, color: s.color, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                                    <Icon size={20} />
                                </span>
                            </div>
                        );
                    })}
                </div>

                <div className="ex-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(280px, 340px) 1fr', gap: '1.25rem', alignItems: 'start' }}>
                    {/* Left: form + category breakdown */}
                    <div style={{ display: 'grid', gap: '1.25rem' }}>
                        <form onSubmit={submit} style={{ ...cardStyle, padding: '1.4rem 1.6rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: COLORS.ink }}>
                                    {editingId !== null ? 'Edit expense' : 'Add expense'}
                                </h2>
                                {editingId !== null && (
                                    <button type="button" onClick={resetForm} className="ex-icon" aria-label="Cancel editing" style={{ width: 28, height: 28, borderRadius: 8, border: 'none', background: 'transparent', color: COLORS.muted, display: 'grid', placeItems: 'center', cursor: 'pointer' }}>
                                        <X size={15} />
                                    </button>
                                )}
                            </div>

                            <label htmlFor="ex-cat" style={labelStyle}>Category</label>
                            <select id="ex-cat" className="ex-field" value={form.data.category} onChange={(e) => form.setData('category', e.target.value)} style={fieldStyle}>
                                {categories.map((c) => (
                                    <option key={c} value={c}>{c}</option>
                                ))}
                            </select>
                            {form.errors.category && <div style={{ color: COLORS.red, fontSize: '0.74rem', marginTop: 4 }}>{form.errors.category}</div>}

                            <label htmlFor="ex-desc" style={labelStyle}>Description</label>
                            <input
                                id="ex-desc"
                                className="ex-field"
                                value={form.data.description}
                                onChange={(e) => form.setData('description', e.target.value)}
                                placeholder="e.g. Sugar, electricity, water"
                                maxLength={255}
                                style={fieldStyle}
                            />
                            {form.errors.description && <div style={{ color: COLORS.red, fontSize: '0.74rem', marginTop: 4 }}>{form.errors.description}</div>}

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.7rem' }}>
                                <div>
                                    <label htmlFor="ex-amount" style={labelStyle}>Amount (₱)</label>
                                    <input
                                        id="ex-amount"
                                        className="ex-field"
                                        type="number"
                                        inputMode="decimal"
                                        min="0"
                                        step="0.01"
                                        value={form.data.amount}
                                        onChange={(e) => form.setData('amount', e.target.value)}
                                        placeholder="0.00"
                                        style={fieldStyle}
                                    />
                                    {form.errors.amount && <div style={{ color: COLORS.red, fontSize: '0.74rem', marginTop: 4 }}>{form.errors.amount}</div>}
                                </div>
                                <div>
                                    <label htmlFor="ex-date" style={labelStyle}>Date</label>
                                    <input
                                        id="ex-date"
                                        className="ex-field"
                                        type="date"
                                        value={form.data.expense_date}
                                        onChange={(e) => form.setData('expense_date', e.target.value)}
                                        style={fieldStyle}
                                    />
                                    {form.errors.expense_date && <div style={{ color: COLORS.red, fontSize: '0.74rem', marginTop: 4 }}>{form.errors.expense_date}</div>}
                                </div>
                            </div>

                            <button
                                type="submit"
                                className="ex-btn"
                                disabled={form.processing}
                                style={{
                                    width: '100%',
                                    marginTop: '1.1rem',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '0.4rem',
                                    padding: '0.75rem',
                                    borderRadius: '10px',
                                    border: 'none',
                                    background: `linear-gradient(135deg, ${COLORS.accent}, ${COLORS.accentEnd})`,
                                    color: '#fff',
                                    fontWeight: 700,
                                    fontSize: '0.9rem',
                                    cursor: 'pointer',
                                }}
                            >
                                <Plus size={16} />
                                {form.processing ? 'Saving…' : editingId !== null ? 'Save changes' : 'Add expense'}
                            </button>
                        </form>

                        {/* Category breakdown */}
                        <div style={{ ...cardStyle, padding: '1.4rem 1.6rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <TrendingDown size={17} color={COLORS.brown} />
                                <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: COLORS.ink }}>This month by category</h2>
                            </div>
                            {summary.by_category.length === 0 ? (
                                <div style={{ marginTop: '0.9rem', border: '2px dashed #f0d9c0', borderRadius: 14, padding: '1.4rem 1rem', textAlign: 'center', color: COLORS.muted, fontSize: '0.84rem', fontWeight: 600 }}>
                                    No expenses yet.
                                </div>
                            ) : (
                                <div style={{ display: 'grid', gap: '0.85rem', marginTop: '1rem' }}>
                                    {summary.by_category.map((c) => (
                                        <div key={c.category}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: 5 }}>
                                                <span style={{ fontWeight: 800, color: COLORS.ink }}>{c.category}</span>
                                                <span style={{ fontWeight: 600, color: COLORS.muted }}>
                                                    {formatCurrency(c.total)} · {c.percent}%
                                                </span>
                                            </div>
                                            <div style={{ height: 7, borderRadius: 999, background: '#f7e6d3', overflow: 'hidden' }}>
                                                <div style={{ width: `${c.percent}%`, height: '100%', borderRadius: 999, background: categoryStyle(c.category).bar }} />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right: list */}
                    <div style={{ ...cardStyle, padding: '1.4rem 1.6rem', minWidth: 0 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.8rem', marginBottom: '1rem' }}>
                            <div>
                                <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: COLORS.ink }}>All expenses</h2>
                                <div style={{ fontSize: '0.8rem', fontWeight: 600, color: COLORS.muted, marginTop: '0.2rem' }}>
                                    {filtered.length} {filtered.length === 1 ? 'record' : 'records'} · {formatCurrency(filteredTotal)}
                                </div>
                            </div>
                            <div style={{ position: 'relative' }}>
                                <Search size={15} color={COLORS.muted} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)' }} />
                                <input
                                    className="ex-field"
                                    value={query}
                                    onChange={(e) => {
                                        setQuery(e.target.value);
                                        setPage(1);
                                    }}
                                    placeholder="Search"
                                    style={{ ...fieldStyle, width: 'auto', minWidth: 180, borderRadius: 999, padding: '0.5rem 0.9rem 0.5rem 2.2rem', fontSize: '0.82rem' }}
                                />
                            </div>
                        </div>

                        {/* Category filter */}
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '1rem' }}>
                            {['All', ...categories].map((c) => {
                                const active = filter === c;
                                return (
                                    <button
                                        key={c}
                                        type="button"
                                        className="ex-chip"
                                        onClick={() => {
                                            setFilter(c);
                                            setPage(1);
                                        }}
                                        style={{
                                            border: 'none',
                                            cursor: 'pointer',
                                            padding: '0.35rem 0.85rem',
                                            borderRadius: 999,
                                            fontSize: '0.78rem',
                                            fontWeight: 700,
                                            background: active ? COLORS.brown : '#f7e6d3',
                                            color: active ? '#fff' : COLORS.muted,
                                            transition: 'all 0.2s ease',
                                        }}
                                    >
                                        {c}
                                    </button>
                                );
                            })}
                        </div>

                        <div style={{ overflowX: 'auto', borderRadius: 14, border: `1px solid ${COLORS.line}` }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 560 }}>
                                <thead>
                                    <tr>
                                        {['Date', 'Category', 'Description', 'Amount', ''].map((h, i) => (
                                            <th key={i} style={{ ...thStyle, textAlign: h === 'Amount' ? 'right' : 'left' }}>{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {filtered.length === 0 ? (
                                        <tr>
                                            <td colSpan={5} style={{ padding: '2.2rem 1rem', textAlign: 'center', color: COLORS.muted, fontSize: '0.86rem', fontWeight: 600 }}>
                                                {expenses.length === 0 ? 'No expenses.' : 'No matches.'}
                                            </td>
                                        </tr>
                                    ) : (
                                        paged.map((e) => {
                                            const cs = categoryStyle(e.category);
                                            return (
                                                <tr key={e.id} className="ex-row">
                                                    <td style={{ ...tdStyle, fontSize: '0.82rem', fontWeight: 600, color: COLORS.muted, whiteSpace: 'nowrap' }}>{dateLabel(e.expense_date)}</td>
                                                    <td style={tdStyle}>
                                                        <span style={{ display: 'inline-block', background: cs.bg, color: cs.text, borderRadius: 999, padding: '0.25rem 0.7rem', fontSize: '0.74rem', fontWeight: 700, whiteSpace: 'nowrap' }}>
                                                            {e.category}
                                                        </span>
                                                    </td>
                                                    <td style={{ ...tdStyle, fontSize: '0.88rem', fontWeight: 700, color: COLORS.ink }}>
                                                        {e.description}
                                                        {e.from_restock && (
                                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginLeft: 8, fontSize: '0.68rem', fontWeight: 700, color: COLORS.green }}>
                                                                <PackageOpen size={11} /> restock
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 800, color: COLORS.ink }}>{formatCurrency(e.amount)}</td>
                                                    <td style={{ ...tdStyle, whiteSpace: 'nowrap', textAlign: 'right' }}>
                                                        <button type="button" className="ex-icon" aria-label={`Edit ${e.description}`} onClick={() => startEdit(e)} style={{ width: 30, height: 30, borderRadius: 9, border: 'none', background: 'transparent', color: COLORS.brown, display: 'inline-grid', placeItems: 'center', cursor: 'pointer' }}>
                                                            <Pencil size={14} />
                                                        </button>
                                                        <button type="button" className="ex-icon-del" aria-label={`Delete ${e.description}`} onClick={() => remove(e)} style={{ width: 30, height: 30, borderRadius: 9, border: 'none', background: 'transparent', color: COLORS.red, display: 'inline-grid', placeItems: 'center', cursor: 'pointer' }}>
                                                            <Trash2 size={14} />
                                                        </button>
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
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem', marginTop: '1rem' }}>
                                <div style={{ fontSize: '0.78rem', fontWeight: 600, color: COLORS.muted }}>
                                    Showing {pageStart + 1}–{Math.min(pageStart + PAGE_SIZE, filtered.length)} of {filtered.length}
                                </div>
                                {totalPages > 1 && (
                                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                                        <button
                                            type="button"
                                            className="ex-btn"
                                            aria-label="Previous page"
                                            disabled={currentPage === 1}
                                            onClick={() => setPage(currentPage - 1)}
                                            style={pageBtnStyle(false, currentPage === 1)}
                                        >
                                            <ChevronLeft size={15} />
                                        </button>
                                        {pageNumbers.map((n, i) => (
                                            <span key={n} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                                                {i > 0 && n - pageNumbers[i - 1] > 1 && <span style={{ color: COLORS.muted, fontWeight: 700 }}>…</span>}
                                                <button
                                                    type="button"
                                                    className="ex-btn"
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
                                            className="ex-btn"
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
            </div>
        </AppLayout>
    );
}