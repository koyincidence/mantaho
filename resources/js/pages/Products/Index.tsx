import AppLayout from '../../Layouts/AppLayout';
import { useForm, router } from '@inertiajs/react';
import { FormEvent, useState } from 'react';
import { Coffee, Pencil, Plus, Trash2, X } from 'lucide-react';
import type { CSSProperties } from 'react';

type Size = 'munti' | 'sulit' | 'malaki';

interface ProductSizeRow {
  id: number;
  size: Size;
  price: number;
  cup: string | null; // name of the cup that is deducted automatically
  available: number | null; // how many more cups can be made; null = no cup set
}

interface ProductFlavorRow {
  id: number;
  name: string;
}

interface Product {
  id: number;
  name: string;
  flavors: ProductFlavorRow[];
  sizes: ProductSizeRow[];
}

interface ProductsIndexProps {
  products: Product[];
}

interface EditSize {
  enabled: boolean;
  price: string;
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
  red: '#c0392b', // used only for errors and the delete button
};

const cardStyle: CSSProperties = {
  background: '#fff',
  borderRadius: '20px',
  boxShadow: '0 2px 12px rgba(122, 68, 36, 0.07)',
  border: '1px solid rgba(240, 217, 192, 0.6)',
};

const ALL_SIZES: Size[] = ['munti', 'sulit', 'malaki'];

const SIZE_LABELS: Record<Size, string> = {
  munti: 'Munti',
  sulit: 'Sulit',
  malaki: 'Malaki',
};

// Neutral brown shades (light to dark as the size gets bigger), no red/green/yellow
const SIZE_BADGE: Record<Size, { bg: string; color: string }> = {
  munti: { bg: '#f7e6d3', color: COLORS.brownDark },
  sulit: { bg: '#efd2b3', color: COLORS.brownDark },
  malaki: { bg: '#e3b98f', color: COLORS.brownDark },
};

function formatCurrency(value: number): string {
  return `₱${Number(value).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

const smallInputStyle: CSSProperties = {
  flex: 1,
  minWidth: 0,
  padding: '0.5rem 0.65rem',
  borderRadius: '8px',
  border: `1px solid ${COLORS.grid}`,
  background: '#fdf3e2',
  fontSize: '0.85rem',
};

const addBtnStyle: CSSProperties = {
  padding: '0 0.8rem',
  borderRadius: '8px',
  border: `1px solid ${COLORS.grid}`,
  background: '#f7e6d3',
  color: COLORS.brown,
  fontWeight: 700,
  fontSize: '0.8rem',
  cursor: 'pointer',
};

const chipStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '0.3rem',
  fontSize: '0.72rem',
  fontWeight: 600,
  padding: '0.2rem 0.3rem 0.2rem 0.6rem',
  borderRadius: '999px',
  background: '#f7e6d3',
  color: COLORS.brown,
};

const chipXStyle: CSSProperties = {
  border: 'none',
  background: 'transparent',
  color: COLORS.brown,
  cursor: 'pointer',
  display: 'grid',
  placeItems: 'center',
  padding: 0,
};

const iconBtnBase: CSSProperties = {
  width: '32px',
  height: '32px',
  borderRadius: '8px',
  display: 'inline-grid',
  placeItems: 'center',
  cursor: 'pointer',
  transition: 'background 0.2s ease',
};

const labelStyle: CSSProperties = {
  display: 'block',
  fontSize: '0.8rem',
  fontWeight: 700,
  color: COLORS.ink,
  marginBottom: '0.35rem',
};

// Cup status for one size (neutral colors only; warnings are shown in bold text)
function cupStatus(s: ProductSizeRow): { text: string; color: string; bold: boolean } {
  if (s.available === null || !s.cup) return { text: 'No cup set · cannot be sold', color: COLORS.brownDark, bold: true };
  if (s.available <= 0) return { text: `${s.cup} · Out of stock`, color: COLORS.brownDark, bold: true };
  if (s.available <= 10) return { text: `${s.cup} · Only ${s.available} left`, color: COLORS.brownDark, bold: true };
  return { text: `${s.cup} · ${s.available} pcs`, color: COLORS.muted, bold: false };
}

export default function ProductsIndex({ products }: ProductsIndexProps) {
  // ----- Add form -----
  const [flavorInput, setFlavorInput] = useState('');

  const { data, setData, processing, errors, reset } = useForm({
    name: '',
    flavors: [] as string[],
    enabledSizes: { munti: false, sulit: false, malaki: false } as Record<Size, boolean>,
    prices: { munti: '', sulit: '', malaki: '' } as Record<Size, string>,
  });

  // 'sizes' is not part of the useForm data, so read its error separately
  const sizesError = (errors as Record<string, string | undefined>).sizes;

  // ----- Edit (name, flavors, sizes + prices) -----
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');
  const [editFlavors, setEditFlavors] = useState<string[]>([]);
  const [editInput, setEditInput] = useState('');
  const [editSizes, setEditSizes] = useState<Record<Size, EditSize>>({
    munti: { enabled: false, price: '' },
    sulit: { enabled: false, price: '' },
    malaki: { enabled: false, price: '' },
  });
  const [editError, setEditError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function toggleSize(size: Size) {
    setData('enabledSizes', { ...data.enabledSizes, [size]: !data.enabledSizes[size] });
  }

  function setPrice(size: Size, value: string) {
    setData('prices', { ...data.prices, [size]: value });
  }

  function addFlavor() {
    const name = flavorInput.trim();
    if (!name || data.flavors.some((f) => f.toLowerCase() === name.toLowerCase())) return;
    setData('flavors', [...data.flavors, name]);
    setFlavorInput('');
  }

  function removeFlavor(name: string) {
    setData('flavors', data.flavors.filter((f) => f !== name));
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();

    const sizes = ALL_SIZES.filter((s) => data.enabledSizes[s]).map((s) => ({
      size: s,
      price: data.prices[s],
    }));

    router.post(
      '/products',
      { name: data.name, flavors: data.flavors, sizes },
      {
        onSuccess: () => {
          reset('name');
          setData('flavors', []);
          setFlavorInput('');
          setData('enabledSizes', { munti: false, sulit: false, malaki: false });
          setData('prices', { munti: '', sulit: '', malaki: '' });
        },
      },
    );
  }

  function handleDelete(id: number) {
    if (confirm('Are you sure you want to delete this product?')) {
      router.delete(`/products/${id}`);
    }
  }

  // ----- editor -----
  function startEdit(product: Product) {
    const sizes: Record<Size, EditSize> = {
      munti: { enabled: false, price: '' },
      sulit: { enabled: false, price: '' },
      malaki: { enabled: false, price: '' },
    };
    product.sizes.forEach((s) => {
      sizes[s.size] = { enabled: true, price: String(s.price) };
    });

    setEditingId(product.id);
    setEditName(product.name);
    setEditFlavors(product.flavors.map((f) => f.name));
    setEditInput('');
    setEditSizes(sizes);
    setEditError(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditFlavors([]);
    setEditInput('');
    setEditError(null);
  }

  function addEditFlavor() {
    const name = editInput.trim();
    if (!name || editFlavors.some((f) => f.toLowerCase() === name.toLowerCase())) return;
    setEditFlavors([...editFlavors, name]);
    setEditInput('');
  }

  function saveEdit(product: Product) {
    // Also include whatever is typed in the text field, even if Add was not pressed
    const pending = editInput.trim();
    const flavors =
      pending && !editFlavors.some((f) => f.toLowerCase() === pending.toLowerCase())
        ? [...editFlavors, pending]
        : editFlavors;

    const sizes = ALL_SIZES.filter((s) => editSizes[s].enabled).map((s) => ({
      size: s,
      price: editSizes[s].price,
    }));

    if (sizes.length === 0) {
      setEditError('At least one size is required.');
      return;
    }
    if (sizes.some((s) => s.price === '' || Number(s.price) < 0)) {
      setEditError('Enter a price for every selected size.');
      return;
    }

    setSaving(true);
    setEditError(null);
    router.put(
      `/products/${product.id}`,
      { name: editName, flavors, sizes },
      {
        preserveScroll: true,
        onSuccess: () => cancelEdit(),
        onError: (errs) => setEditError(String(Object.values(errs)[0] ?? 'Changes could not be saved.')),
        onFinish: () => setSaving(false),
      },
    );
  }

  return (
    <AppLayout>
      <style>{`
        .mt-card { transition: transform 0.2s ease, box-shadow 0.2s ease; }
        .mt-card:hover { transform: translateY(-3px); box-shadow: 0 10px 28px rgba(122, 68, 36, 0.16); }
        .mt-row { transition: border-color 0.2s ease, background 0.2s ease; }
        .mt-row:hover { border-color: ${COLORS.line}; background: #fffaf2; }
        .mt-del:hover { background: #fbe0dc; }
        .mt-edit:hover { background: #f7e6d3; }
      `}</style>

      <div style={{ maxWidth: '1180px', margin: '0 auto' }}>
        <div style={{ marginBottom: '1.75rem' }}>
          <h1 style={{ margin: 0, fontSize: '1.7rem', fontWeight: 800, letterSpacing: '-0.02em', color: COLORS.ink }}>
            Products
          </h1>
          <div style={{ fontSize: '0.85rem', color: COLORS.muted, marginTop: '0.3rem', lineHeight: 1.5 }}>
            Manage your taho menu and pricing.{' '}
            <strong style={{ color: COLORS.ink }}>Munti</strong> uses a Small cup,{' '}
            <strong style={{ color: COLORS.ink }}>Sulit</strong> a Medium cup, and{' '}
            <strong style={{ color: COLORS.ink }}>Malaki</strong> a Large cup.
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 360px) 1fr', gap: '1.25rem', alignItems: 'start' }}>
          {/* Add product form */}
          <div className="mt-card" style={{ ...cardStyle, padding: '1.4rem 1.6rem' }}>
            <h2 style={{ margin: '0 0 0.25rem', fontSize: '1.2rem', fontWeight: 700, color: COLORS.ink }}>Add new product</h2>
            <p style={{ margin: '0 0 1.1rem', fontSize: '0.8rem', color: COLORS.muted, lineHeight: 1.45 }}>
              Add flavors, choose which sizes this product comes in, and set a price for each size.
            </p>

            <form onSubmit={handleSubmit}>
              <label style={labelStyle}>Product name</label>
              <input
                type="text"
                placeholder="e.g. Taho"
                value={data.name}
                onChange={(e) => setData('name', e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.6rem 0.75rem',
                  borderRadius: '8px',
                  border: `1px solid ${COLORS.grid}`,
                  background: '#fdf3e2',
                  fontSize: '0.88rem',
                  marginBottom: '0.25rem',
                  boxSizing: 'border-box',
                }}
              />
              {errors.name && <p style={{ color: COLORS.red, fontSize: '0.75rem', margin: '0 0 0.75rem' }}>{errors.name}</p>}

              {/* Flavors */}
              <label style={{ ...labelStyle, margin: '0.6rem 0 0.35rem' }}>Flavors</label>
              <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '0.5rem' }}>
                <input
                  type="text"
                  placeholder="e.g. Strawberry"
                  value={flavorInput}
                  onChange={(e) => setFlavorInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault(); // prevents submitting the whole form
                      addFlavor();
                    }
                  }}
                  style={smallInputStyle}
                />
                <button type="button" onClick={addFlavor} style={addBtnStyle}>
                  Add
                </button>
              </div>
              {data.flavors.length > 0 && (
                <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
                  {data.flavors.map((f) => (
                    <span key={f} style={chipStyle}>
                      {f}
                      <button type="button" onClick={() => removeFlavor(f)} aria-label={`Remove ${f}`} style={chipXStyle}>
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              {errors.flavors && <p style={{ color: COLORS.red, fontSize: '0.75rem', margin: '0 0 0.5rem' }}>{errors.flavors}</p>}

              <label style={{ ...labelStyle, margin: '0.6rem 0 0.5rem' }}>Available sizes</label>
              {ALL_SIZES.map((size) => (
                <div
                  key={size}
                  className="mt-row"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.6rem',
                    padding: '0.55rem 0.65rem',
                    borderRadius: '10px',
                    border: `1px solid ${COLORS.grid}`,
                    marginBottom: '0.5rem',
                  }}
                >
                  <input type="checkbox" checked={data.enabledSizes[size]} onChange={() => toggleSize(size)} />
                  <span style={{ fontSize: '0.85rem', fontWeight: 700, color: COLORS.ink, width: '60px' }}>{SIZE_LABELS[size]}</span>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="Price"
                    value={data.prices[size]}
                    onChange={(e) => setPrice(size, e.target.value)}
                    disabled={!data.enabledSizes[size]}
                    style={{
                      flex: 1,
                      padding: '0.4rem 0.5rem',
                      borderRadius: '6px',
                      border: `1px solid ${COLORS.grid}`,
                      fontSize: '0.85rem',
                      opacity: data.enabledSizes[size] ? 1 : 0.5,
                    }}
                  />
                </div>
              ))}
              {sizesError && <p style={{ color: COLORS.red, fontSize: '0.75rem', margin: '0 0 0.5rem' }}>{sizesError}</p>}

              <button
                type="submit"
                disabled={processing}
                style={{
                  width: '100%',
                  marginTop: '0.75rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.4rem',
                  padding: '0.75rem',
                  background: `linear-gradient(135deg, ${COLORS.line}, ${COLORS.lineEnd})`,
                  border: 'none',
                  borderRadius: '10px',
                  fontWeight: 700,
                  color: '#fff',
                  fontSize: '0.9rem',
                  cursor: processing ? 'not-allowed' : 'pointer',
                  opacity: processing ? 0.7 : 1,
                }}
              >
                <Plus size={17} />
                Add Product
              </button>
            </form>
          </div>

          {/* Products list */}
          <div className="mt-card" style={{ ...cardStyle, padding: '1.4rem 1.6rem' }}>
            <div style={{ marginBottom: '1.1rem' }}>
              <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: COLORS.ink }}>Menu items</h2>
              <div style={{ fontSize: '0.8rem', color: COLORS.muted, marginTop: '0.2rem' }}>
                <strong style={{ color: COLORS.ink }}>{products.length}</strong> product{products.length !== 1 ? 's' : ''} on your menu
              </div>
            </div>

            {products.length === 0 ? (
              <div
                style={{
                  border: `2px dashed ${COLORS.grid}`,
                  borderRadius: '16px',
                  padding: '2.5rem 1rem',
                  textAlign: 'center',
                  color: COLORS.muted,
                  fontSize: '0.9rem',
                }}
              >
                No products yet. Add your first one!
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {products.map((product) => {
                  const isEditing = editingId === product.id;

                  return (
                    <div
                      key={product.id}
                      className="mt-row"
                      style={{ border: `1px solid ${COLORS.grid}`, borderRadius: '14px', padding: '0.9rem 1rem' }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
                        <div style={{ display: 'flex', gap: '0.6rem', minWidth: 0 }}>
                          <span
                            style={{
                              width: '34px',
                              height: '34px',
                              borderRadius: '10px',
                              background: '#f7e6d3',
                              color: COLORS.brown,
                              display: 'grid',
                              placeItems: 'center',
                              flexShrink: 0,
                            }}
                          >
                            <Coffee size={16} />
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 700, fontSize: '1rem', color: COLORS.ink, marginBottom: '0.25rem' }}>
                              {product.name}
                            </div>
                            <div style={{ fontSize: '0.78rem', color: COLORS.muted, marginBottom: '0.5rem' }}>
                              {product.flavors.length === 0 ? (
                                'No flavors set'
                              ) : (
                                <>
                                  <strong style={{ color: COLORS.ink }}>Flavors:</strong>{' '}
                                  {product.flavors.map((f) => f.name).join(' · ')}
                                </>
                              )}
                            </div>

                            {product.sizes.length === 0 ? (
                              <span style={{ fontSize: '0.78rem', color: COLORS.muted }}>No sizes set</span>
                            ) : (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                                {product.sizes.map((s) => {
                                  const status = cupStatus(s);
                                  return (
                                    <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                                      <span
                                        style={{
                                          fontSize: '0.74rem',
                                          fontWeight: 700,
                                          padding: '0.2rem 0.6rem',
                                          borderRadius: '999px',
                                          background: SIZE_BADGE[s.size].bg,
                                          color: SIZE_BADGE[s.size].color,
                                        }}
                                      >
                                        {SIZE_LABELS[s.size]} · {formatCurrency(s.price)}
                                      </span>
                                      <span style={{ fontSize: '0.74rem', color: status.color, fontWeight: status.bold ? 700 : 400 }}>
                                        {status.text}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: '0.4rem', flexShrink: 0 }}>
                          <button
                            onClick={() => (isEditing ? cancelEdit() : startEdit(product))}
                            aria-label="Edit product"
                            title="Edit product"
                            className="mt-edit"
                            style={{
                              ...iconBtnBase,
                              border: `1px solid ${COLORS.grid}`,
                              background: isEditing ? '#f7e6d3' : '#fff',
                              color: COLORS.brown,
                            }}
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            onClick={() => handleDelete(product.id)}
                            aria-label="Delete product"
                            title="Delete product"
                            className="mt-del"
                            style={{
                              ...iconBtnBase,
                              border: '1px solid #f3d9d4',
                              background: '#fdf1ef',
                              color: COLORS.red,
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      {/* Inline editor: name, flavors, sizes + prices */}
                      {isEditing && (
                        <div style={{ marginTop: '0.85rem', paddingTop: '0.85rem', borderTop: `1px dashed ${COLORS.grid}` }}>
                          <label style={labelStyle}>Product name</label>
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            style={{ ...smallInputStyle, width: '100%', boxSizing: 'border-box', marginBottom: '0.8rem' }}
                          />

                          <label style={labelStyle}>Flavors</label>
                          {editFlavors.length > 0 && (
                            <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
                              {editFlavors.map((f) => (
                                <span key={f} style={chipStyle}>
                                  {f}
                                  <button
                                    type="button"
                                    onClick={() => setEditFlavors(editFlavors.filter((x) => x !== f))}
                                    aria-label={`Remove ${f}`}
                                    style={chipXStyle}
                                  >
                                    <X size={12} />
                                  </button>
                                </span>
                              ))}
                            </div>
                          )}
                          <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '0.8rem' }}>
                            <input
                              type="text"
                              placeholder="e.g. Strawberry"
                              value={editInput}
                              onChange={(e) => setEditInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  addEditFlavor();
                                }
                              }}
                              style={smallInputStyle}
                            />
                            <button type="button" onClick={addEditFlavor} style={addBtnStyle}>
                              Add
                            </button>
                          </div>

                          <label style={labelStyle}>Sizes and prices</label>
                          {ALL_SIZES.map((size) => (
                            <div
                              key={size}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.6rem',
                                padding: '0.45rem 0.65rem',
                                borderRadius: '10px',
                                border: `1px solid ${COLORS.grid}`,
                                marginBottom: '0.4rem',
                              }}
                            >
                              <input
                                type="checkbox"
                                checked={editSizes[size].enabled}
                                onChange={() =>
                                  setEditSizes({ ...editSizes, [size]: { ...editSizes[size], enabled: !editSizes[size].enabled } })
                                }
                              />
                              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: COLORS.ink, width: '60px' }}>
                                {SIZE_LABELS[size]}
                              </span>
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                placeholder="Price"
                                value={editSizes[size].price}
                                disabled={!editSizes[size].enabled}
                                onChange={(e) =>
                                  setEditSizes({ ...editSizes, [size]: { ...editSizes[size], price: e.target.value } })
                                }
                                style={{
                                  flex: 1,
                                  padding: '0.4rem 0.5rem',
                                  borderRadius: '6px',
                                  border: `1px solid ${COLORS.grid}`,
                                  fontSize: '0.85rem',
                                  opacity: editSizes[size].enabled ? 1 : 0.5,
                                }}
                              />
                            </div>
                          ))}

                          {editError && (
                            <p style={{ color: COLORS.red, fontSize: '0.78rem', margin: '0.4rem 0 0' }}>{editError}</p>
                          )}

                          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.8rem' }}>
                            <button
                              type="button"
                              onClick={() => saveEdit(product)}
                              disabled={saving}
                              style={{
                                padding: '0.5rem 1rem',
                                borderRadius: '8px',
                                border: 'none',
                                background: `linear-gradient(135deg, ${COLORS.line}, ${COLORS.lineEnd})`,
                                color: '#fff',
                                fontWeight: 700,
                                fontSize: '0.8rem',
                                cursor: saving ? 'not-allowed' : 'pointer',
                                opacity: saving ? 0.7 : 1,
                              }}
                            >
                              Save changes
                            </button>
                            <button
                              type="button"
                              onClick={cancelEdit}
                              style={{
                                padding: '0.5rem 1rem',
                                borderRadius: '8px',
                                border: `1px solid ${COLORS.grid}`,
                                background: '#fff',
                                color: COLORS.muted,
                                fontWeight: 700,
                                fontSize: '0.8rem',
                                cursor: 'pointer',
                              }}
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}