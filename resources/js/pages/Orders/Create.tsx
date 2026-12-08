import { useMemo, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import { Check, Minus, Plus, X } from 'lucide-react';
import type { CSSProperties } from 'react';
import CustomerLayout from '../../Layouts/CustomerLayout';
import { COLORS, Photo, SIZE_INFO, cardStyle, formatCurrency, productPhoto, sortMenu, useCart } from '../../lib/storefront';
import type { Product } from '../../lib/storefront';
import { OUT_OF_AREA_MESSAGE, isInServiceArea } from '../../lib/serviceArea';
import LocationPicker from '../../Components/LocationPicker';
import MenuShowcase from '../../Components/MenuShowcase';
import type { Pin } from '../../Components/LocationPicker';
import AddonPicker from '../../Components/AddonPicker';
import type { Addon } from '../../Components/AddonPicker';

type SharedProps = { auth?: { user?: { name?: string } | null } };

type Fulfillment = 'pickup' | 'delivery';

// Bawat size ay may kasamang flavors ng product nito
type MenuItem = Product & { flavors?: { id: number; name: string }[] };

// Cart line key: size id lang kung walang flavor; kung may flavor, dinadagdagan para magkaiba ang line
// (hal. Munti-Ube at Munti-Matcha ay magkahiwalay). Compatible sa lumang cart na size id lang.
const FLAVOR_KEY = 1_000_000;
const lineKey = (sizeId: number, flavorId: number | null) => (flavorId ? sizeId + flavorId * FLAVOR_KEY : sizeId);
type Payment = 'cash' | 'gcash';

const stepBtn: CSSProperties = {
  width: 30,
  height: 30,
  border: 'none',
  background: 'transparent',
  color: COLORS.brown,
  display: 'grid',
  placeItems: 'center',
  cursor: 'pointer',
};

const FULFILLMENT_OPTIONS: { value: Fulfillment; label: string }[] = [
  { value: 'pickup', label: 'Pick-up' },
  { value: 'delivery', label: 'Delivery' },
];

const PAYMENT_OPTIONS: { value: Payment; label: string }[] = [
  { value: 'cash', label: 'Cash' },
  { value: 'gcash', label: 'GCash' },
];

const fieldLabelStyle: CSSProperties = {
  display: 'block',
  fontSize: '0.74rem',
  fontWeight: 600,
  color: COLORS.muted,
  margin: '1rem 0 0.3rem',
};

function inputStyle(hasError: boolean): CSSProperties {
  return {
    width: '100%',
    boxSizing: 'border-box',
    padding: '0.6rem 0.75rem',
    borderRadius: 10,
    border: `1px solid ${hasError ? COLORS.red : COLORS.line}`,
    background: '#fffdf9',
    fontSize: '0.86rem',
    fontFamily: 'inherit',
  };
}

export default function OrdersCreate({ products, addons }: { products: MenuItem[]; addons: Addon[] }) {
  const page = usePage<SharedProps>();
  const loggedIn = Boolean(page.props.auth?.user);
  const cart = useCart();

  const menu = useMemo(() => sortMenu(products) as MenuItem[], [products]);
  const byId = useMemo(() => new Map(menu.map((p) => [p.id, p])), [menu]);

  // Naka-group per product (kung ano ang nilagay sa Products page, lalabas dito kasama ang mga size nito)
  const groups = useMemo(() => {
    const order = ['munti', 'sulit', 'malaki'];
    const map = new Map<string, Product[]>();
    menu.forEach((p) => map.set(p.name, [...(map.get(p.name) ?? []), p]));
    return Array.from(map, ([name, sizes]) => ({
      name,
      sizes: [...sizes].sort((a, b) => order.indexOf(a.size) - order.indexOf(b.size)),
    }));
  }, [menu]);

  // /menu?product=ID preselects that cup (used by the landing page cards)
  const [selectedId, setSelectedId] = useState<number | null>(() => {
    const wanted = Number(new URLSearchParams(page.url.split('?')[1] ?? '').get('product'));
    if (byId.has(wanted)) return wanted;
    return (menu.find((p) => p.size === 'sulit') ?? menu[0])?.id ?? null;
  });
  const [quantity, setQuantity] = useState(1);
  const [flavorId, setFlavorId] = useState<number | null>(null);
  const [addonQuantities, setAddonQuantities] = useState<Record<number, number>>({});
  const [pickup, setPickup] = useState('');
  const [fulfillment, setFulfillment] = useState<Fulfillment>('pickup');
  const [address, setAddress] = useState('');
  const [payment, setPayment] = useState<Payment>('cash');
  const [pin, setPin] = useState<Pin | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const isDelivery = fulfillment === 'delivery';
  const pinOutOfArea = pin !== null && !isInServiceArea(pin);

  const selected = selectedId !== null ? (byId.get(selectedId) ?? null) : null;
  const flavors = selected?.flavors ?? [];
  // Kung hindi pa pumili o ibang product na, default sa unang flavor
  const activeFlavorId = flavors.some((f) => f.id === flavorId) ? flavorId : (flavors[0]?.id ?? null);

  const lines = cart.lines.flatMap((l) => {
    const sizeId = l.productId % FLAVOR_KEY;
    const lineFlavorId = Math.floor(l.productId / FLAVOR_KEY) || null;
    const product = byId.get(sizeId);
    if (!product) return [];
    const flavor = product.flavors?.find((f) => f.id === lineFlavorId) ?? null;
    return [{ key: l.productId, product, flavor, quantity: l.quantity, total: Number(product.price) * l.quantity }];
  });
  const total = lines.reduce((sum, l) => sum + l.total, 0);
  const cups = lines.reduce((sum, l) => sum + l.quantity, 0);

  function setAddonQuantity(id: number, qty: number) {
    setAddonQuantities((prev) => {
      const next = { ...prev };
      if (qty <= 0) delete next[id];
      else next[id] = qty;
      return next;
    });
  }

  const addonLines = addons
    .filter((a) => (addonQuantities[a.id] ?? 0) > 0)
    .map((a) => ({ ...a, quantity: addonQuantities[a.id], lineTotal: Number(a.price) * addonQuantities[a.id] }));
  const addonsTotal = addonLines.reduce((sum, a) => sum + a.lineTotal, 0);
  const grandTotal = total + addonsTotal;

  function addToCart() {
    if (!selected) return;
    cart.add(lineKey(selected.id, activeFlavorId), quantity);
    setQuantity(1);
  }

  function submit() {
    if (lines.length === 0 || submitting) return;

    const newErrors: Record<string, string> = {};
    if (!pickup.trim()) {
      newErrors.pickup_name = isDelivery ? 'Please enter your name.' : 'Please enter a name for pickup.';
    }
    if (isDelivery) {
      if (!address.trim()) {
        newErrors.delivery_address = 'Please enter your delivery address.';
      }
      if (!pin) {
        newErrors.delivery_pin = 'Please pin your location on the map.';
      } else if (!isInServiceArea(pin)) {
        newErrors.delivery_pin = OUT_OF_AREA_MESSAGE;
      }
    }
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    router.post(
      '/orders',
      {
        pickup_name: pickup.trim(),
        fulfillment_type: fulfillment,
        payment_method: payment,
        // Address is only sent for delivery orders
        delivery_address: isDelivery ? address.trim() : null,
        delivery_lat: isDelivery ? (pin?.lat ?? null) : null,
        delivery_lng: isDelivery ? (pin?.lng ?? null) : null,
        items: lines.map((l) => ({ product_size_id: l.product.id, flavor_id: l.flavor?.id ?? null, quantity: l.quantity })),
        addons: addonLines.map((a) => ({ addon_id: a.id, quantity: a.quantity })),
      },
      {
        preserveScroll: true,
        onStart: () => setSubmitting(true),
        onFinish: () => setSubmitting(false),
        onSuccess: () => {
          cart.clear();
          setAddonQuantities({});
        },
        onError: (errs) => {
          // Ang backend ay delivery_lat / delivery_lng ang key; ipakita sa ilalim ng mapa
          const mapped: Record<string, string> = { ...errs };
          const pinError = errs.delivery_lat ?? errs.delivery_lng;
          if (pinError) mapped.delivery_pin = pinError;
          delete mapped.delivery_lat;
          delete mapped.delivery_lng;
          setErrors(mapped);
        },
      },
    );
  }

  const knownErrorKeys = ['pickup_name', 'delivery_address', 'delivery_pin'];
  const otherError = Object.entries(errors).find(([key]) => !knownErrorKeys.includes(key))?.[1];

  function toggleButton(active: boolean): CSSProperties {
    return {
      flex: 1,
      padding: '0.55rem 0.5rem',
      borderRadius: 10,
      border: `1.5px solid ${active ? COLORS.accent : COLORS.line}`,
      background: active ? COLORS.band : '#fff',
      color: COLORS.title,
      fontWeight: 700,
      fontSize: '0.82rem',
      cursor: 'pointer',
    };
  }

  const paymentNote =
    payment === 'gcash'
      ? 'Pay via GCash · The shop will confirm your payment details'
      : isDelivery
        ? 'Cash on delivery · Ready in approximately 10–15 minutes'
        : 'Pay upon pickup · Ready in approximately 10–15 minutes';

  // Naka-disable ang submit kapag delivery at labas ng Pangasinan ang pin
  const submitDisabled = lines.length === 0 || submitting || (isDelivery && pinOutOfArea);

  return (
    <CustomerLayout>
      <style>{`
        .ck-grid { display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 1.4rem; align-items: start; }
        .ck-summary { position: sticky; top: 84px; }
        .ck-row { transition: background 0.15s ease, border-color 0.15s ease; }
        .ck-row:hover { border-color: ${COLORS.accent} !important; }
        .ck-btn { transition: transform 0.15s ease, filter 0.15s ease; }
        .ck-btn:hover:not(:disabled) { transform: translateY(-1px); filter: brightness(1.05); }
        .ck-btn:disabled { opacity: 0.55; cursor: not-allowed; }
        .ck-input:focus { outline: none; border-color: ${COLORS.accent}; box-shadow: 0 0 0 3px rgba(240, 160, 48, 0.2); }
        @media (max-width: 860px) { .ck-grid { grid-template-columns: 1fr; } .ck-summary { position: static; } }
      `}</style>

      <div style={{ marginBottom: '1.5rem' }}>
        <div style={{ fontSize: '0.66rem', fontWeight: 700, color: COLORS.accent, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
          Freshly made for you
        </div>
        <h1 style={{ margin: '0.25rem 0 0.3rem', fontSize: '1.9rem', fontWeight: 800, letterSpacing: '-0.02em', color: COLORS.title }}>
          Build your taho order
        </h1>
        <p style={{ margin: 0, fontSize: '0.86rem', color: COLORS.muted }}>
          Choose your cup, adjust the quantity, then review your cart.
        </p>
      </div>

      <div className="ck-grid">
        {/* Select + quantity */}
        <section style={{ ...cardStyle, padding: '1.3rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem' }}>
            <h2 style={{ margin: 0, fontSize: '1rem', color: COLORS.title }}>1. Pick your drink and size</h2>
            <span
              style={{
                background: '#fbe3b0',
                color: '#a86a10',
                borderRadius: 999,
                padding: '0.2rem 0.65rem',
                fontSize: '0.62rem',
                fontWeight: 800,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
              }}
            >
              {groups.length} {groups.length === 1 ? 'product' : 'products'}
            </span>
          </div>

          {menu.length === 0 ? (
            <div style={{ padding: '2rem 1rem', textAlign: 'center', color: COLORS.muted, fontSize: '0.9rem' }}>
              The menu is being prepared. Please check back soon.
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '0.8rem' }} role="radiogroup" aria-label="Product and size">
              {groups.map((g) => {
                const groupActive = g.sizes.some((p) => p.id === selectedId);
                return (
                  <div
                    key={g.name}
                    style={{
                      borderRadius: 16,
                      padding: '0.85rem 0.9rem 0.9rem',
                      border: `1.5px solid ${groupActive ? COLORS.accent : COLORS.line}`,
                      background: groupActive ? '#fffaf1' : '#fff',
                      transition: 'border-color 0.15s ease, background 0.15s ease',
                    }}
                  >
                    <div style={{ fontWeight: 800, fontSize: '1rem', color: COLORS.title, marginBottom: '0.6rem' }}>{g.name}</div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '0.5rem' }}>
                      {g.sizes.map((p) => {
                        const info = SIZE_INFO[p.size];
                        const checked = p.id === selectedId;
                        return (
                          <label
                            key={p.id}
                            className="ck-row"
                            style={{
                              display: 'block',
                              position: 'relative',
                              cursor: 'pointer',
                              padding: '0.65rem 0.75rem',
                              borderRadius: 12,
                              textAlign: 'left',
                              background: checked ? COLORS.band : '#fff',
                              border: `1.5px solid ${checked ? COLORS.accent : COLORS.line}`,
                            }}
                          >
                            <input
                              type="radio"
                              name="size"
                              checked={checked}
                              onChange={() => setSelectedId(p.id)}
                              style={{ position: 'absolute', opacity: 0, pointerEvents: 'none' }}
                            />
                            <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                              <span style={{ fontWeight: 700, fontSize: '0.84rem', color: COLORS.title, textTransform: 'capitalize' }}>{p.size}</span>
                              {checked && <Check size={14} color={COLORS.accent} />}
                            </span>
                            <span style={{ display: 'block', fontWeight: 800, fontSize: '1.02rem', color: COLORS.title, margin: '0.15rem 0' }}>
                              {formatCurrency(Number(p.price))}
                            </span>
                            <span style={{ display: 'block', fontSize: '0.7rem', color: COLORS.muted }}>{info.oz}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {flavors.length > 0 && (
            <div style={{ borderTop: `1px solid ${COLORS.line}`, marginTop: '1.2rem', paddingTop: '1.1rem' }}>
              <h2 style={{ margin: 0, fontSize: '1rem', color: COLORS.title }}>2. Flavor</h2>
              <div style={{ fontSize: '0.74rem', color: COLORS.muted, margin: '2px 0 0.7rem' }}>
                Choose your flavor for {selected?.name}
              </div>
              <div role="radiogroup" aria-label="Flavor" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {flavors.map((f) => {
                  const on = f.id === activeFlavorId;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      className="ck-btn"
                      onClick={() => setFlavorId(f.id)}
                      style={{
                        padding: '0.45rem 0.9rem',
                        borderRadius: 999,
                        border: `1.5px solid ${on ? COLORS.accent : COLORS.line}`,
                        background: on ? COLORS.band : '#fff',
                        color: COLORS.title,
                        fontWeight: 700,
                        fontSize: '0.8rem',
                        cursor: 'pointer',
                      }}
                    >
                      {f.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '1rem',
              borderTop: `1px solid ${COLORS.line}`,
              marginTop: '1.2rem',
              paddingTop: '1.1rem',
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: '1rem', color: COLORS.title }}>{flavors.length > 0 ? '3' : '2'}. Quantity</h2>
              <div style={{ fontSize: '0.74rem', color: COLORS.muted, marginTop: 2 }}>How many cups?</div>
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', border: `1px solid ${COLORS.line}`, borderRadius: 10, background: '#fff' }}>
              <button type="button" aria-label="Decrease quantity" onClick={() => setQuantity((q) => Math.max(1, q - 1))} style={stepBtn}>
                <Minus size={14} />
              </button>
              <span style={{ minWidth: 26, textAlign: 'center', fontWeight: 700, color: COLORS.title }}>{quantity}</span>
              <button type="button" aria-label="Increase quantity" onClick={() => setQuantity((q) => Math.min(99, q + 1))} style={stepBtn}>
                <Plus size={14} />
              </button>
            </div>
          </div>

          <button
            type="button"
            className="ck-btn"
            disabled={!selected}
            onClick={addToCart}
            style={{
              width: '100%',
              marginTop: '1.1rem',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.45rem',
              padding: '0.85rem',
              borderRadius: 12,
              border: 'none',
              background: COLORS.accent,
              color: COLORS.accentInk,
              fontWeight: 700,
              fontSize: '0.92rem',
              cursor: 'pointer',
            }}
          >
            <Plus size={16} />
            Add to cart{selected ? ` · ${formatCurrency(Number(selected.price) * quantity)}` : ''}
          </button>
        </section>

        {/* Cart */}
        <aside className="ck-summary">
          <div style={{ ...cardStyle, padding: '1.25rem 1.3rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '0.9rem' }}>
              <h2 style={{ margin: 0, fontSize: '1rem', color: COLORS.title }}>Your cart</h2>
              <span style={{ fontSize: '0.74rem', color: COLORS.muted }}>
                {cups} {cups === 1 ? 'cup' : 'cups'}
              </span>
            </div>

            {lines.length === 0 ? (
              <div
                style={{
                  border: '2px dashed #f0d9c0',
                  borderRadius: 14,
                  padding: '1.4rem 1rem',
                  textAlign: 'center',
                  color: COLORS.muted,
                  fontSize: '0.84rem',
                }}
              >
                Your cart is empty. Pick a size and add it to start.
              </div>
            ) : (
              <div style={{ display: 'grid', gap: '0.8rem' }}>
                {lines.map((l) => (
                  <div key={l.key} style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                    <Photo src={productPhoto(l.product)} alt="" radius={10} style={{ width: 42, height: 42, flexShrink: 0 }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '0.84rem', fontWeight: 700, color: COLORS.title }}>{l.product.name}</div>
                      <div style={{ fontSize: '0.72rem', color: COLORS.muted }}>
                        {l.flavor ? `${l.flavor.name} · ` : ''}
                        {SIZE_INFO[l.product.size].oz} · Qty {l.quantity}
                      </div>
                    </div>
                    <div style={{ fontSize: '0.86rem', fontWeight: 700, color: COLORS.title }}>{formatCurrency(l.total)}</div>
                    <button
                      type="button"
                      aria-label={`Remove ${l.product.name}`}
                      onClick={() => cart.remove(l.key)}
                      style={{ width: 24, height: 24, borderRadius: 8, border: 'none', background: 'transparent', color: COLORS.muted, display: 'grid', placeItems: 'center', cursor: 'pointer' }}
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <AddonPicker
              addons={addons}
              quantities={addonQuantities}
              onChange={setAddonQuantity}
              disabled={submitting}
            />

            <div style={{ borderTop: `1px dashed ${COLORS.line}`, marginTop: '1rem', paddingTop: '0.9rem', display: 'grid', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: COLORS.muted }}>
                <span>Subtotal</span>
                <span>{formatCurrency(total)}</span>
              </div>
              {addonsTotal > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: COLORS.muted }}>
                  <span>Add-ons</span>
                  <span>{formatCurrency(addonsTotal)}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: COLORS.muted }}>
                <span>{isDelivery ? 'Delivery fee' : 'Pickup'}</span>
                {isDelivery ? (
                  <span style={{ fontWeight: 600 }}>Confirmed by shop</span>
                ) : (
                  <span style={{ color: COLORS.green, fontWeight: 700 }}>Free</span>
                )}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 4 }}>
                <span style={{ fontWeight: 700, color: COLORS.title }}>Total</span>
                <span style={{ fontWeight: 800, fontSize: '1.6rem', color: COLORS.title, letterSpacing: '-0.02em' }}>
                  {formatCurrency(grandTotal)}
                </span>
              </div>
            </div>

            {/* Pick-up or delivery */}
            <div style={{ ...fieldLabelStyle, marginBottom: '0.4rem' }} id="fulfillment-label">
              Order type
            </div>
            <div role="radiogroup" aria-labelledby="fulfillment-label" style={{ display: 'flex', gap: '0.5rem' }}>
              {FULFILLMENT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={fulfillment === opt.value}
                  className="ck-btn"
                  onClick={() => setFulfillment(opt.value)}
                  style={toggleButton(fulfillment === opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Name */}
            <label htmlFor="pickup-name" style={fieldLabelStyle}>
              {isDelivery ? 'Your name' : 'Pickup name'}
            </label>
            <input
              id="pickup-name"
              className="ck-input"
              value={pickup}
              onChange={(e) => setPickup(e.target.value)}
              placeholder="Juan dela Cruz"
              maxLength={100}
              style={inputStyle(Boolean(errors.pickup_name))}
            />
            {errors.pickup_name && <div style={{ color: COLORS.red, fontSize: '0.74rem', marginTop: 4 }}>{errors.pickup_name}</div>}

            {/* Address (delivery only) */}
            {isDelivery && (
              <>
                <label htmlFor="delivery-address" style={fieldLabelStyle}>
                  Delivery address
                </label>
                <textarea
                  id="delivery-address"
                  className="ck-input"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House/Unit no., street, barangay, town"
                  rows={3}
                  maxLength={500}
                  style={{ ...inputStyle(Boolean(errors.delivery_address)), resize: 'vertical' }}
                />
                {errors.delivery_address && (
                  <div style={{ color: COLORS.red, fontSize: '0.74rem', marginTop: 4 }}>{errors.delivery_address}</div>
                )}

                <LocationPicker
                  value={pin}
                  onChange={(p) => {
                    setPin(p);
                    // Burahin ang lumang pin error kapag gumalaw ang pin
                    setErrors((prev) => {
                      const { delivery_pin: _ignored, ...rest } = prev;
                      return rest;
                    });
                  }}
                  onAddress={setAddress}
                />
                {errors.delivery_pin && !pinOutOfArea && (
                  <div style={{ color: COLORS.red, fontSize: '0.74rem', marginTop: 4 }}>{errors.delivery_pin}</div>
                )}
              </>
            )}

            {/* Payment */}
            <div style={{ ...fieldLabelStyle, marginBottom: '0.4rem' }} id="payment-label">
              Mode of payment
            </div>
            <div role="radiogroup" aria-labelledby="payment-label" style={{ display: 'flex', gap: '0.5rem' }}>
              {PAYMENT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={payment === opt.value}
                  className="ck-btn"
                  onClick={() => setPayment(opt.value)}
                  style={toggleButton(payment === opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {otherError && (
              <div role="alert" style={{ marginTop: '0.7rem', background: '#fdf1ef', border: '1px solid #f3d9d4', color: COLORS.red, borderRadius: 10, padding: '0.5rem 0.75rem', fontSize: '0.78rem' }}>
                {otherError}
              </div>
            )}

            {loggedIn ? (
              <button
                type="button"
                className="ck-btn"
                disabled={submitDisabled}
                onClick={submit}
                style={{
                  width: '100%',
                  marginTop: '0.9rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.45rem',
                  padding: '0.8rem',
                  borderRadius: 12,
                  border: 'none',
                  background: COLORS.mint,
                  color: COLORS.mintInk,
                  fontWeight: 700,
                  fontSize: '0.92rem',
                  cursor: 'pointer',
                }}
              >
                {submitting ? 'Submitting…' : 'Submit order'}
                {!submitting && <Check size={16} />}
              </button>
            ) : (
              <Link
                href="/my-orders"
                className="ck-btn"
                style={{
                  marginTop: '0.9rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0.8rem',
                  borderRadius: 12,
                  background: COLORS.accent,
                  color: COLORS.accentInk,
                  textDecoration: 'none',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                }}
              >
                Sign in to submit your order
              </Link>
            )}

            <p style={{ margin: '0.8rem 0 0', fontSize: '0.7rem', color: COLORS.muted, textAlign: 'center' }}>
              {paymentNote}
            </p>
          </div>
        </aside>
      </div>

      {/* Full menu with pictures, para makita ng customer ang lahat ng flavors at presyo */}
      <div style={{ marginTop: '3rem' }}>
        <MenuShowcase />
      </div>
    </CustomerLayout>
  );
}