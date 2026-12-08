import { useEffect, useMemo, useState } from 'react';
import { router } from '@inertiajs/react';
import { ChevronLeft, ChevronRight, Download, Minus, Plus, X } from 'lucide-react';
import AppLayout from '../../Layouts/AppLayout';
import type { CSSProperties } from 'react';

type Size = 'munti' | 'sulit' | 'malaki';

interface ProductSizeOption {
    id: number; // product_size id
    size: Size;
    price: number;
}

interface FlavorOption {
    id: number;
    name: string;
}

interface ProductOption {
    id: number;
    name: string;
    flavors: FlavorOption[];
    sizes: ProductSizeOption[];
}

interface Sale {
    id: number;
    time: string; // ISO timestamp
    product_name: string;
    size_label: Size | null; // null for old sales
    flavor_label: string | null;
    order_code: string | null; // null = walk-in
    quantity: number;
    payment_method: 'cash' | 'gcash';
    total: number;
}

// One cart line (not recorded until confirmed)
interface CartLine {
    key: string;
    sizeId: number;
    productName: string;
    size: Size;
    flavorId: number | null;
    flavorName: string | null;
    price: number;
    quantity: number;
}

interface SalesIndexProps {
    products: ProductOption[];
    sales: Sale[];
    todaysTotal: number;
    loyaltyDiscountPerCup: number;
}

// Same palette as Dashboard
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

const SIZE_LABELS: Record<Size, string> = {
    munti: 'Munti',
    sulit: 'Sulit',
    malaki: 'Malaki',
};

function formatCurrency(value: number): string {
    return `₱${Number(value).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function timeLabel(iso: string): string {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? iso : d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

// Same card surface as Dashboard: 20px radius, soft border, lighter shadow
const cardStyle: CSSProperties = {
    background: '#fff',
    borderRadius: '20px',
    boxShadow: '0 2px 12px rgba(122, 68, 36, 0.07)',
    border: '1px solid rgba(240, 217, 192, 0.6)',
};

const selectStyle: CSSProperties = {
    width: '100%',
    padding: '0.6rem 0.75rem',
    borderRadius: '8px',
    border: `1px solid ${COLORS.grid}`,
    background: '#fdf3e2',
    fontSize: '0.88rem',
    marginBottom: '0.9rem',
};

const labelStyle: CSSProperties = {
    display: 'block',
    fontSize: '0.82rem',
    fontWeight: 700,
    color: COLORS.ink,
    marginBottom: '0.35rem',
};

const PAGE_SIZE = 10;

// ----- Cart persistence -----
// The cart is kept in the browser (localStorage), so it is still there after the cashier
// opens another page (e.g. Ingredients to check the cups) and comes back.
const CART_STORAGE_KEY = 'mantaho.pos.cart.v1';

interface SavedCart {
    cart: CartLine[];
    hasLoyaltyCard: boolean;
    paymentMethod: 'cash' | 'gcash';
}

function loadSavedCart(products: ProductOption[]): SavedCart {
    const empty: SavedCart = { cart: [], hasLoyaltyCard: false, paymentMethod: 'cash' };

    try {
        const raw = window.localStorage.getItem(CART_STORAGE_KEY);
        if (!raw) return empty;

        const parsed = JSON.parse(raw) as Partial<SavedCart>;
        if (!parsed || !Array.isArray(parsed.cart)) return empty;

        // Re-check every saved line against the current menu: drop lines whose size or flavor
        // no longer exists, and use the current price and names.
        const cart: CartLine[] = [];
        for (const line of parsed.cart) {
            const product = products.find((p) => p.sizes.some((s) => s.id === line?.sizeId));
            const size = product?.sizes.find((s) => s.id === line.sizeId);
            if (!product || !size) continue;

            let flavorId: number | null = null;
            let flavorName: string | null = null;
            if (line.flavorId != null) {
                const flavor = product.flavors.find((f) => f.id === line.flavorId);
                if (!flavor) continue;
                flavorId = flavor.id;
                flavorName = flavor.name;
            }

            const quantity = Math.min(99, Math.max(1, Math.floor(Number(line.quantity) || 1)));
            cart.push({
                key: `${size.id}-${flavorId ?? 0}`,
                sizeId: size.id,
                productName: product.name,
                size: size.size,
                flavorId,
                flavorName,
                price: size.price,
                quantity,
            });
        }

        return {
            cart,
            hasLoyaltyCard: parsed.hasLoyaltyCard === true,
            paymentMethod: parsed.paymentMethod === 'gcash' ? 'gcash' : 'cash',
        };
    } catch {
        return empty;
    }
}

// Page numbers to show: first, last and the ones next to the current page (with '…' in between)
function pageNumbers(current: number, total: number): (number | '…')[] {
    const keep = new Set([1, total, current - 1, current, current + 1].filter((n) => n >= 1 && n <= total));
    const sorted = Array.from(keep).sort((a, b) => a - b);
    const out: (number | '…')[] = [];
    sorted.forEach((n, i) => {
        if (i > 0 && n - sorted[i - 1] > 1) out.push('…');
        out.push(n);
    });
    return out;
}

const tdBase: CSSProperties = { padding: '0.65rem 0.7rem', fontSize: '0.84rem', fontWeight: 600, color: COLORS.ink };

export default function SalesIndex({ products, sales, todaysTotal, loyaltyDiscountPerCup }: SalesIndexProps) {
    const [productId, setProductId] = useState<number | ''>(products[0]?.id ?? '');
    const [flavorId, setFlavorId] = useState<number | ''>('');
    const [sizeId, setSizeId] = useState<number | ''>('');
    const [quantity, setQuantity] = useState(1);
    const [saved] = useState<SavedCart>(() => loadSavedCart(products));
    const [hasLoyaltyCard, setHasLoyaltyCard] = useState(saved.hasLoyaltyCard);
    const [paymentMethod, setPaymentMethod] = useState<'cash' | 'gcash'>(saved.paymentMethod);
    const [submitting, setSubmitting] = useState(false);
    const [stockError, setStockError] = useState<string | null>(null);
    const [cart, setCart] = useState<CartLine[]>(saved.cart);
    const [showPreview, setShowPreview] = useState(false);
    const [page, setPage] = useState(1);

    const selectedProduct = products.find((p) => p.id === productId) ?? null;
    const availableFlavors = selectedProduct?.flavors ?? [];
    const availableSizes = selectedProduct?.sizes ?? [];

    // Whenever the chosen product changes, default the flavor and size to the first available ones for it.
    useEffect(() => {
        setFlavorId(availableFlavors[0]?.id ?? '');
        setSizeId(availableSizes[0]?.id ?? '');
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [productId]);

    const selectedSize = availableSizes.find((s) => s.id === sizeId) ?? null;

    // Save the cart on every change; remove it when the cart is empty (e.g. after a confirmed sale)
    useEffect(() => {
        try {
            if (cart.length === 0) {
                window.localStorage.removeItem(CART_STORAGE_KEY);
            } else {
                window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({ cart, hasLoyaltyCard, paymentMethod }));
            }
        } catch {
            // Storage is blocked or full: the cart still works, it just will not be remembered
        }
    }, [cart, hasLoyaltyCard, paymentMethod]);

    useEffect(() => {
        if (!showPreview) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !submitting) setShowPreview(false);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [showPreview, submitting]);

    // Cart preview: computed per line, the same way the server does it
    const { subtotal, discount, total, cups } = useMemo(() => {
        let sub = 0;
        let disc = 0;
        let tot = 0;
        let cupCount = 0;
        for (const line of cart) {
            const lineSub = line.price * line.quantity;
            const lineDisc = hasLoyaltyCard ? loyaltyDiscountPerCup * line.quantity : 0;
            sub += lineSub;
            disc += Math.min(lineDisc, lineSub);
            tot += Math.max(lineSub - lineDisc, 0);
            cupCount += line.quantity;
        }
        return { subtotal: sub, discount: disc, total: tot, cups: cupCount };
    }, [cart, hasLoyaltyCard, loyaltyDiscountPerCup]);

    const totalCupsToday = sales.reduce((sum, s) => sum + s.quantity, 0);

    // Pagination of transactions (10 per page)
    const totalPages = Math.max(1, Math.ceil(sales.length / PAGE_SIZE));
    const currentPage = Math.min(page, totalPages);
    const pageStart = (currentPage - 1) * PAGE_SIZE;
    const pagedSales = sales.slice(pageStart, pageStart + PAGE_SIZE);

    // When there is a new sale, go back to page 1 to see the latest one right away
    useEffect(() => {
        setPage(1);
    }, [sales.length]);

    const needsFlavor = availableFlavors.length > 0 && flavorId === '';
    const canAdd = selectedSize !== null && !needsFlavor;

    function addToCart() {
        if (!selectedSize || !selectedProduct || needsFlavor) return;
        const flavor = availableFlavors.find((f) => f.id === flavorId) ?? null;
        const key = `${selectedSize.id}-${flavor?.id ?? 0}`;
        setStockError(null);

        setCart((prev) => {
            const existing = prev.find((l) => l.key === key);
            if (existing) {
                return prev.map((l) => (l.key === key ? { ...l, quantity: Math.min(l.quantity + quantity, 99) } : l));
            }
            return [
                ...prev,
                {
                    key,
                    sizeId: selectedSize.id,
                    productName: selectedProduct.name,
                    size: selectedSize.size,
                    flavorId: flavor?.id ?? null,
                    flavorName: flavor?.name ?? null,
                    price: selectedSize.price,
                    quantity,
                },
            ];
        });
        setQuantity(1);
    }

    function changeLineQuantity(key: string, delta: number) {
        setCart((prev) =>
            prev.map((l) => (l.key === key ? { ...l, quantity: Math.min(99, Math.max(1, l.quantity + delta)) } : l)),
        );
    }

    function removeLine(key: string) {
        setCart((prev) => prev.filter((l) => l.key !== key));
    }

    function clearCart() {
        if (cart.length === 0) return;
        if (confirm('Remove all items from the cart?')) {
            setCart([]);
            setHasLoyaltyCard(false);
            setStockError(null);
        }
    }

    // One request for the whole cart: all or nothing
    function confirmSale() {
        if (cart.length === 0 || submitting) return;
        setSubmitting(true);
        setStockError(null);
        router.post(
            '/sales',
            {
                items: cart.map((l) => ({ product_size_id: l.sizeId, flavor_id: l.flavorId, quantity: l.quantity })),
                has_loyalty_card: hasLoyaltyCard,
                payment_method: paymentMethod,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setCart([]);
                    setHasLoyaltyCard(false);
                    setShowPreview(false);
                },
                // The preview stays open so the reason can be seen (e.g. not enough cups)
                onError: (errors) => {
                    setStockError(errors.stock ?? Object.values(errors).join(' '));
                },
                onFinish: () => setSubmitting(false),
            },
        );
    }

    function exportCsv() {
        window.location.href = '/sales/export';
    }

    return (
        <AppLayout>
            <style>{`
                .mt-card { transition: transform 0.2s ease, box-shadow 0.2s ease; }
                .mt-card:hover { transform: translateY(-3px); box-shadow: 0 10px 28px rgba(122, 68, 36, 0.16); }
                .mt-pay:hover { border-color: ${COLORS.brown}; }
            `}</style>

            <div style={{ maxWidth: '1180px', margin: '0 auto' }}>
                {/* Header */}
                <div
                    style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        flexWrap: 'wrap',
                        gap: '1rem',
                        marginBottom: '1.75rem',
                    }}
                >
                    <h1 style={{ margin: 0, fontSize: '1.7rem', fontWeight: 800, letterSpacing: '-0.02em', color: COLORS.ink }}>
                        Daily sales
                    </h1>
                    <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '0.74rem', fontWeight: 700, color: COLORS.ink, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                            Today&apos;s sales
                        </div>
                        <div style={{ fontSize: '2.1rem', fontWeight: 800, letterSpacing: '-0.02em', color: COLORS.brown }}>
                            {formatCurrency(todaysTotal)}
                        </div>
                    </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(280px, 340px) 1fr', gap: '1.25rem', alignItems: 'start' }}>
                    <div style={{ display: 'grid', gap: '1.25rem' }}>
                    {/* Add item to cart */}
                    <div className="mt-card" style={{ ...cardStyle, padding: '1.4rem 1.6rem' }}>
                        <h2 style={{ margin: '0 0 1.1rem', fontSize: '1.2rem', fontWeight: 700, color: COLORS.ink }}>Add item</h2>

                        {products.length === 0 ? (
                            <p style={{ fontSize: '0.85rem', fontWeight: 600, color: COLORS.muted }}>
                                No products yet. Add one in Products first.
                            </p>
                        ) : (
                            <>
                                {/* Product */}
                                <label style={labelStyle}>Product</label>
                                <select
                                    value={productId}
                                    onChange={(e) => setProductId(Number(e.target.value))}
                                    style={selectStyle}
                                >
                                    {products.map((p) => (
                                        <option key={p.id} value={p.id}>
                                            {p.name}
                                        </option>
                                    ))}
                                </select>

                                {/* Flavor — only shows if the selected product has flavors */}
                                {availableFlavors.length > 0 && (
                                    <>
                                        <label style={labelStyle}>Flavor</label>
                                        <select
                                            value={flavorId}
                                            onChange={(e) => setFlavorId(Number(e.target.value))}
                                            style={selectStyle}
                                        >
                                            {availableFlavors.map((f) => (
                                                <option key={f.id} value={f.id}>
                                                    {f.name}
                                                </option>
                                            ))}
                                        </select>
                                    </>
                                )}

                                {/* Size — only what's available for the selected product */}
                                <label style={labelStyle}>Size</label>
                                <select
                                    value={sizeId}
                                    onChange={(e) => setSizeId(Number(e.target.value))}
                                    style={selectStyle}
                                    disabled={availableSizes.length === 0}
                                >
                                    {availableSizes.length === 0 ? (
                                        <option value="">No sizes available</option>
                                    ) : (
                                        availableSizes.map((s) => (
                                            <option key={s.id} value={s.id}>
                                                {SIZE_LABELS[s.size]} · {formatCurrency(s.price)}
                                            </option>
                                        ))
                                    )}
                                </select>
                            </>
                        )}

                        {/* Quantity */}
                        <label style={labelStyle}>Quantity</label>
                        <select
                            value={quantity}
                            onChange={(e) => setQuantity(Number(e.target.value))}
                            style={selectStyle}
                        >
                            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                                <option key={n} value={n}>
                                    {n} cup{n > 1 ? 's' : ''}
                                </option>
                            ))}
                        </select>

                        <button
                            type="button"
                            onClick={addToCart}
                            disabled={!canAdd}
                            style={{
                                width: '100%',
                                padding: '0.75rem',
                                borderRadius: '10px',
                                border: `1.5px solid ${COLORS.brown}`,
                                background: '#fff',
                                color: COLORS.brown,
                                fontWeight: 700,
                                fontSize: '0.9rem',
                                cursor: canAdd ? 'pointer' : 'not-allowed',
                                opacity: canAdd ? 1 : 0.5,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '0.4rem',
                            }}
                        >
                            <Plus size={16} />
                            Add to cart{selectedSize ? ` · ${formatCurrency(selectedSize.price * quantity)}` : ''}
                        </button>
                    </div>

                    {/* Cart: preview before confirming */}
                    <div className="mt-card" style={{ ...cardStyle, padding: '1.4rem 1.6rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '0.9rem' }}>
                            <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: COLORS.ink }}>Cart</h2>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.7rem', fontSize: '0.8rem', fontWeight: 600, color: COLORS.muted }}>
                                {cups} cup{cups === 1 ? '' : 's'}
                                {cart.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={clearCart}
                                        style={{ border: 'none', background: 'transparent', color: COLORS.red, fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                                    >
                                        Clear
                                    </button>
                                )}
                            </span>
                        </div>

                        {cart.length === 0 ? (
                            <div
                                style={{
                                    border: '2px dashed #f0d9c0',
                                    borderRadius: '12px',
                                    padding: '1.2rem 1rem',
                                    textAlign: 'center',
                                    color: COLORS.muted,
                                    fontSize: '0.84rem',
                                    fontWeight: 600,
                                    marginBottom: '0.9rem',
                                }}
                            >
                                Your cart is empty. Choose an item and click Add to cart.
                            </div>
                        ) : (
                            <div style={{ display: 'grid', gap: '0.7rem', marginBottom: '0.9rem' }}>
                                {cart.map((l) => (
                                    <div key={l.key} style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ fontSize: '0.86rem', fontWeight: 800, color: COLORS.ink }}>
                                                {l.productName}
                                                {l.flavorName ? ` (${l.flavorName})` : ''}
                                            </div>
                                            <div style={{ fontSize: '0.74rem', fontWeight: 600, color: COLORS.muted }}>
                                                {SIZE_LABELS[l.size]} · {formatCurrency(l.price)} each
                                            </div>
                                        </div>
                                        <div style={{ display: 'inline-flex', alignItems: 'center', border: `1px solid ${COLORS.grid}`, borderRadius: '8px' }}>
                                            <button
                                                type="button"
                                                aria-label="Decrease quantity"
                                                onClick={() => changeLineQuantity(l.key, -1)}
                                                style={{ width: 26, height: 26, border: 'none', background: 'transparent', color: COLORS.brown, display: 'grid', placeItems: 'center', cursor: 'pointer' }}
                                            >
                                                <Minus size={12} />
                                            </button>
                                            <span style={{ minWidth: 22, textAlign: 'center', fontWeight: 700, fontSize: '0.82rem', color: COLORS.ink }}>{l.quantity}</span>
                                            <button
                                                type="button"
                                                aria-label="Increase quantity"
                                                onClick={() => changeLineQuantity(l.key, 1)}
                                                style={{ width: 26, height: 26, border: 'none', background: 'transparent', color: COLORS.brown, display: 'grid', placeItems: 'center', cursor: 'pointer' }}
                                            >
                                                <Plus size={12} />
                                            </button>
                                        </div>
                                        <div style={{ minWidth: 64, textAlign: 'right', fontSize: '0.86rem', fontWeight: 800, color: COLORS.ink }}>
                                            {formatCurrency(l.price * l.quantity)}
                                        </div>
                                        <button
                                            type="button"
                                            aria-label={`Remove ${l.productName}`}
                                            onClick={() => removeLine(l.key)}
                                            style={{ width: 24, height: 24, border: 'none', background: 'transparent', color: COLORS.muted, display: 'grid', placeItems: 'center', cursor: 'pointer' }}
                                        >
                                            <X size={14} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Loyalty card: applies to the whole cart */}
                        <label
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.6rem',
                                padding: '0.65rem 0.8rem',
                                borderRadius: '10px',
                                border: `1px solid ${COLORS.grid}`,
                                marginBottom: '0.9rem',
                                cursor: 'pointer',
                                fontSize: '0.86rem',
                                fontWeight: 700,
                                color: COLORS.ink,
                            }}
                        >
                            <input
                                type="checkbox"
                                checked={hasLoyaltyCard}
                                onChange={(e) => setHasLoyaltyCard(e.target.checked)}
                            />
                            Loyalty card
                            <span style={{ marginLeft: 'auto', fontSize: '0.76rem', fontWeight: 600, color: COLORS.muted }}>
                                −{formatCurrency(loyaltyDiscountPerCup)}/cup
                            </span>
                        </label>

                        {/* Payment method */}
                        <label style={{ ...labelStyle, marginBottom: '0.4rem' }}>Payment method</label>
                        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.9rem' }}>
                            {(['cash', 'gcash'] as const).map((method) => (
                                <button
                                    key={method}
                                    type="button"
                                    className="mt-pay"
                                    onClick={() => setPaymentMethod(method)}
                                    style={{
                                        flex: 1,
                                        padding: '0.55rem',
                                        borderRadius: '8px',
                                        border: `1px solid ${paymentMethod === method ? COLORS.brown : COLORS.grid}`,
                                        background: paymentMethod === method ? COLORS.brown : '#fff',
                                        color: paymentMethod === method ? '#fff' : COLORS.ink,
                                        fontSize: '0.85rem',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                        transition: 'border-color 0.2s ease',
                                    }}
                                >
                                    {method === 'gcash' ? 'GCash' : 'Cash'}
                                </button>
                            ))}
                        </div>

                        {/* Price breakdown */}
                        <div style={{ background: '#fdf3e2', borderRadius: '10px', padding: '0.8rem 0.9rem', marginBottom: '1rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', fontWeight: 600, color: COLORS.muted }}>
                                <span>Subtotal</span>
                                <span>{formatCurrency(subtotal)}</span>
                            </div>
                            {hasLoyaltyCard && cart.length > 0 && (
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', fontWeight: 600, color: COLORS.green, marginTop: '0.25rem' }}>
                                    <span>Loyalty discount</span>
                                    <span>−{formatCurrency(discount)}</span>
                                </div>
                            )}
                            <div
                                style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    fontSize: '1rem',
                                    fontWeight: 800,
                                    color: COLORS.ink,
                                    marginTop: '0.5rem',
                                    paddingTop: '0.5rem',
                                    borderTop: `1px solid ${COLORS.grid}`,
                                }}
                            >
                                <span>Total</span>
                                <span>{formatCurrency(total)}</span>
                            </div>
                        </div>

                        {stockError && !showPreview && (
                            <div
                                role="alert"
                                style={{
                                    background: '#fdf1ef',
                                    border: '1px solid #f3d9d4',
                                    color: COLORS.red,
                                    borderRadius: '10px',
                                    padding: '0.7rem 0.9rem',
                                    fontSize: '0.82rem',
                                    fontWeight: 700,
                                    marginBottom: '0.9rem',
                                }}
                            >
                                {stockError}
                            </div>
                        )}

                        <button
                            onClick={() => {
                                setStockError(null);
                                setShowPreview(true);
                            }}
                            disabled={cart.length === 0 || submitting}
                            style={{
                                width: '100%',
                                padding: '0.75rem',
                                borderRadius: '10px',
                                border: 'none',
                                background: `linear-gradient(135deg, ${COLORS.line}, ${COLORS.lineEnd})`,
                                color: '#fff',
                                fontWeight: 700,
                                fontSize: '0.9rem',
                                cursor: cart.length === 0 || submitting ? 'not-allowed' : 'pointer',
                                opacity: cart.length === 0 || submitting ? 0.6 : 1,
                            }}
                        >
                            {`Review order${cart.length > 0 ? ` · ${formatCurrency(total)}` : ''}`}
                        </button>
                    </div>
                    </div>

                    {/* Today's transactions */}
                    <div className="mt-card" style={{ ...cardStyle, padding: '1.4rem 1.6rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                            <div>
                                <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: COLORS.ink }}>Today&apos;s transactions</h2>
                                <div style={{ fontSize: '0.8rem', fontWeight: 600, color: COLORS.muted, marginTop: '0.2rem' }}>
                                    {sales.length} sales · {totalCupsToday} cups sold
                                </div>
                            </div>
                            <span
                                onClick={exportCsv}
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
                                    cursor: 'pointer',
                                }}
                            >
                                <Download size={13} />
                                Export CSV
                            </span>
                        </div>

                        <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead>
                                    <tr style={{ background: '#fdf3e2' }}>
                                        {['Time', 'Product', 'Size', 'Flavor', 'Qty', 'Payment', 'Source', 'Total'].map((h) => (
                                            <th
                                                key={h}
                                                style={{
                                                    textAlign: 'left',
                                                    padding: '0.55rem 0.7rem',
                                                    fontSize: '0.72rem',
                                                    fontWeight: 800,
                                                    textTransform: 'uppercase',
                                                    letterSpacing: '0.03em',
                                                    color: COLORS.ink,
                                                }}
                                            >
                                                {h}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {sales.length === 0 ? (
                                        <tr>
                                            <td colSpan={8} style={{ padding: '1.5rem', textAlign: 'center', color: COLORS.muted, fontSize: '0.85rem', fontWeight: 600 }}>
                                                No sales yet today.
                                            </td>
                                        </tr>
                                    ) : (
                                        pagedSales.map((sale) => (
                                            <tr key={sale.id} style={{ borderTop: `1px solid ${COLORS.grid}` }}>
                                                <td style={{ ...tdBase, color: COLORS.muted, whiteSpace: 'nowrap' }}>
                                                    {timeLabel(sale.time)}
                                                </td>
                                                <td style={{ ...tdBase, fontSize: '0.88rem', fontWeight: 800 }}>
                                                    {sale.product_name}
                                                </td>
                                                <td style={tdBase}>
                                                    {sale.size_label ? SIZE_LABELS[sale.size_label] : '—'}
                                                </td>
                                                <td style={tdBase}>
                                                    {sale.flavor_label ?? '—'}
                                                </td>
                                                <td style={tdBase}>
                                                    {sale.quantity}
                                                </td>
                                                <td style={{ ...tdBase, textTransform: 'capitalize' }}>
                                                    {sale.payment_method === 'gcash' ? 'GCash' : 'Cash'}
                                                </td>
                                                <td style={{ ...tdBase, fontSize: '0.8rem', color: COLORS.muted, whiteSpace: 'nowrap' }}>
                                                    {sale.order_code ? `Online · #${sale.order_code}` : 'Walk-in'}
                                                </td>
                                                <td style={{ ...tdBase, fontSize: '0.88rem', fontWeight: 800 }}>
                                                    {formatCurrency(sale.total)}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {sales.length > PAGE_SIZE && (
                            <div
                                style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    flexWrap: 'wrap',
                                    gap: '0.6rem',
                                    marginTop: '1rem',
                                    paddingTop: '0.9rem',
                                    borderTop: `1px solid ${COLORS.grid}`,
                                }}
                            >
                                <div style={{ fontSize: '0.78rem', fontWeight: 600, color: COLORS.muted }}>
                                    Showing {pageStart + 1}–{Math.min(pageStart + PAGE_SIZE, sales.length)} of {sales.length}
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                                    <button
                                        type="button"
                                        aria-label="Previous page"
                                        disabled={currentPage === 1}
                                        onClick={() => setPage(currentPage - 1)}
                                        style={{
                                            width: 32,
                                            height: 32,
                                            borderRadius: 8,
                                            border: `1px solid ${COLORS.grid}`,
                                            background: '#fff',
                                            color: COLORS.brown,
                                            display: 'grid',
                                            placeItems: 'center',
                                            cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                                            opacity: currentPage === 1 ? 0.45 : 1,
                                        }}
                                    >
                                        <ChevronLeft size={15} />
                                    </button>
                                    {pageNumbers(currentPage, totalPages).map((n, i) =>
                                        n === '…' ? (
                                            <span key={`gap-${i}`} style={{ padding: '0 0.2rem', color: COLORS.muted, fontWeight: 700 }}>
                                                …
                                            </span>
                                        ) : (
                                            <button
                                                key={n}
                                                type="button"
                                                aria-current={n === currentPage ? 'page' : undefined}
                                                onClick={() => setPage(n)}
                                                style={{
                                                    minWidth: 32,
                                                    height: 32,
                                                    padding: '0 0.4rem',
                                                    borderRadius: 8,
                                                    border: `1px solid ${n === currentPage ? COLORS.brown : COLORS.grid}`,
                                                    background: n === currentPage ? COLORS.brown : '#fff',
                                                    color: n === currentPage ? '#fff' : COLORS.ink,
                                                    fontWeight: 700,
                                                    fontSize: '0.8rem',
                                                    cursor: 'pointer',
                                                }}
                                            >
                                                {n}
                                            </button>
                                        ),
                                    )}
                                    <button
                                        type="button"
                                        aria-label="Next page"
                                        disabled={currentPage === totalPages}
                                        onClick={() => setPage(currentPage + 1)}
                                        style={{
                                            width: 32,
                                            height: 32,
                                            borderRadius: 8,
                                            border: `1px solid ${COLORS.grid}`,
                                            background: '#fff',
                                            color: COLORS.brown,
                                            display: 'grid',
                                            placeItems: 'center',
                                            cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                                            opacity: currentPage === totalPages ? 0.45 : 1,
                                        }}
                                    >
                                        <ChevronRight size={15} />
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Order preview: review and confirm here before it is recorded */}
            {showPreview && cart.length > 0 && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Order preview"
                    onClick={() => !submitting && setShowPreview(false)}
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
                        style={{ ...cardStyle, width: '100%', maxWidth: 440, maxHeight: '90vh', overflowY: 'auto', padding: '1.4rem 1.5rem' }}
                    >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                            <div>
                                <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: COLORS.ink }}>Order preview</h2>
                                <div style={{ fontSize: '0.78rem', fontWeight: 600, color: COLORS.muted, marginTop: 2 }}>
                                    Review before confirming
                                </div>
                            </div>
                            <button
                                type="button"
                                aria-label="Close"
                                disabled={submitting}
                                onClick={() => setShowPreview(false)}
                                style={{ width: 32, height: 32, borderRadius: 10, border: 'none', background: '#f7e6d3', color: COLORS.brown, display: 'grid', placeItems: 'center', cursor: 'pointer' }}
                            >
                                <X size={16} />
                            </button>
                        </div>

                        <div style={{ display: 'grid', gap: '0.65rem', paddingBottom: '0.9rem', borderBottom: `1px dashed ${COLORS.grid}` }}>
                            {cart.map((l) => (
                                <div key={l.key} style={{ display: 'flex', justifyContent: 'space-between', gap: '0.8rem' }}>
                                    <div>
                                        <div style={{ fontSize: '0.88rem', fontWeight: 800, color: COLORS.ink }}>
                                            {l.productName}
                                            {l.flavorName ? ` (${l.flavorName})` : ''}
                                        </div>
                                        <div style={{ fontSize: '0.76rem', fontWeight: 600, color: COLORS.muted }}>
                                            {SIZE_LABELS[l.size]} · {l.quantity} × {formatCurrency(l.price)}
                                        </div>
                                    </div>
                                    <div style={{ fontSize: '0.88rem', fontWeight: 800, color: COLORS.ink }}>
                                        {formatCurrency(l.price * l.quantity)}
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div style={{ display: 'grid', gap: '0.3rem', padding: '0.8rem 0', fontSize: '0.84rem', fontWeight: 600, color: COLORS.muted }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span>{cups} cup{cups === 1 ? '' : 's'}</span>
                                <span>{formatCurrency(subtotal)}</span>
                            </div>
                            {hasLoyaltyCard && (
                                <div style={{ display: 'flex', justifyContent: 'space-between', color: COLORS.green }}>
                                    <span>Loyalty card</span>
                                    <span>−{formatCurrency(discount)}</span>
                                </div>
                            )}
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span>Payment</span>
                                <span style={{ color: COLORS.ink }}>{paymentMethod === 'gcash' ? 'GCash' : 'Cash'}</span>
                            </div>
                        </div>

                        <div
                            style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'baseline',
                                borderTop: `1px solid ${COLORS.grid}`,
                                paddingTop: '0.7rem',
                            }}
                        >
                            <span style={{ fontWeight: 700, color: COLORS.ink }}>Total</span>
                            <span style={{ fontWeight: 800, fontSize: '1.5rem', color: COLORS.ink, letterSpacing: '-0.02em' }}>
                                {formatCurrency(total)}
                            </span>
                        </div>

                        {stockError && (
                            <div
                                role="alert"
                                style={{
                                    background: '#fdf1ef',
                                    border: '1px solid #f3d9d4',
                                    color: COLORS.red,
                                    borderRadius: '10px',
                                    padding: '0.7rem 0.9rem',
                                    fontSize: '0.82rem',
                                    fontWeight: 700,
                                    marginTop: '0.9rem',
                                }}
                            >
                                {stockError}
                            </div>
                        )}

                        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1.1rem' }}>
                            <button
                                type="button"
                                disabled={submitting}
                                onClick={() => setShowPreview(false)}
                                style={{
                                    padding: '0.75rem 1.1rem',
                                    borderRadius: '10px',
                                    border: `1.5px solid ${COLORS.grid}`,
                                    background: '#fff',
                                    color: COLORS.brown,
                                    fontWeight: 700,
                                    fontSize: '0.9rem',
                                    cursor: 'pointer',
                                }}
                            >
                                Back
                            </button>
                            <button
                                type="button"
                                onClick={confirmSale}
                                disabled={submitting}
                                style={{
                                    flex: 1,
                                    padding: '0.75rem',
                                    borderRadius: '10px',
                                    border: 'none',
                                    background: `linear-gradient(135deg, ${COLORS.line}, ${COLORS.lineEnd})`,
                                    color: '#fff',
                                    fontWeight: 700,
                                    fontSize: '0.9rem',
                                    cursor: submitting ? 'not-allowed' : 'pointer',
                                    opacity: submitting ? 0.7 : 1,
                                }}
                            >
                                {submitting ? 'Recording…' : 'Confirm sale'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}