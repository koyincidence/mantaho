import AppLayout from '../../Layouts/AppLayout';
import { useForm, router } from '@inertiajs/react';
import { FormEvent, useState } from 'react';
import { Coffee, Pencil, Plus, Trash2, X } from 'lucide-react';
import type { CSSProperties } from 'react';

type Size = 'munti' | 'sulit' | 'malaki';

interface RecipeRow {
  ingredient_id: number;
  quantity_used: number;
}

interface IngredientOption {
  id: number;
  name: string;
  unit: string;
}

interface ProductSizeRow {
  id: number;
  size: Size;
  price: number;
  ingredients: RecipeRow[];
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
  legacy_recipe: RecipeRow[];
}

interface ProductsIndexProps {
  products: Product[];
  ingredients: IngredientOption[];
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

// Same card surface as Dashboard: 20px radius, soft border, lighter shadow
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

const labelStyle: CSSProperties = {
  display: 'block',
  fontSize: '0.8rem',
  fontWeight: 700,
  color: COLORS.ink,
  marginBottom: '0.35rem',
};

function formatCurrency(value: number): string {
  return `₱${Number(value).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function ProductsIndex({ products, ingredients = [] }: ProductsIndexProps) {
  const [flavorInput, setFlavorInput] = useState('');

  // Recipe modal (ingredients used in 1 cup of a size)
  const [recipeTarget, setRecipeTarget] = useState<{ product: Product; size: ProductSizeRow } | null>(null);
  const [recipeRows, setRecipeRows] = useState<Record<number, string>>({});
  const [recipeSaving, setRecipeSaving] = useState(false);
  const [recipeError, setRecipeError] = useState<string | null>(null);

  const { data, setData, processing, errors, reset } = useForm({
    name: '',
    flavors: [] as string[],
    enabledSizes: { munti: false, sulit: false, malaki: false } as Record<Size, boolean>,
    prices: { munti: '', sulit: '', malaki: '' } as Record<Size, string>,
  });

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

  function openRecipe(product: Product, size: ProductSizeRow) {
    // Show the size's own recipe if it has one; otherwise start from the old product-level recipe.
    const source = (size.ingredients ?? []).length > 0 ? size.ingredients : (product.legacy_recipe ?? []);
    const rows: Record<number, string> = {};
    source.forEach((r) => {
      rows[r.ingredient_id] = String(r.quantity_used);
    });
    setRecipeRows(rows);
    setRecipeError(null);
    setRecipeTarget({ product, size });
  }

  function toggleRecipeRow(id: number) {
    setRecipeRows((prev) => {
      const next = { ...prev };
      if (id in next) delete next[id];
      else next[id] = '';
      return next;
    });
  }

  function setRecipeQty(id: number, value: string) {
    setRecipeRows((prev) => ({ ...prev, [id]: value }));
  }

  function saveRecipe() {
    if (!recipeTarget) return;
    const payload = Object.entries(recipeRows)
      .map(([id, qty]) => ({ ingredient_id: Number(id), quantity_used: Number(qty) }))
      .filter((r) => r.quantity_used > 0);

    router.put(
      `/product-sizes/${recipeTarget.size.id}/recipe`,
      { ingredients: payload },
      {
        preserveScroll: true,
        onStart: () => setRecipeSaving(true),
        onFinish: () => setRecipeSaving(false),
        onSuccess: () => setRecipeTarget(null),
        onError: (errs) => setRecipeError(Object.values(errs)[0] ?? 'Could not save the recipe.'),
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
      `}</style>

      <div style={{ maxWidth: '1180px', margin: '0 auto' }}>
        <div style={{ marginBottom: '1.75rem' }}>
          <h1 style={{ margin: 0, fontSize: '1.7rem', fontWeight: 800, letterSpacing: '-0.02em', color: COLORS.ink }}>
            Products
          </h1>
          <div style={{ fontSize: '0.85rem', color: COLORS.muted, marginTop: '0.3rem', lineHeight: 1.5 }}>
            Manage your taho menu and pricing. <strong style={{ color: COLORS.ink }}>Click a size</strong> to set its recipe
            (ingredients used per cup).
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
                  style={{
                    flex: 1,
                    minWidth: 0,
                    padding: '0.5rem 0.65rem',
                    borderRadius: '8px',
                    border: `1px solid ${COLORS.grid}`,
                    background: '#fdf3e2',
                    fontSize: '0.85rem',
                  }}
                />
                <button
                  type="button"
                  onClick={addFlavor}
                  style={{
                    padding: '0 0.8rem',
                    borderRadius: '8px',
                    border: `1px solid ${COLORS.grid}`,
                    background: '#f7e6d3',
                    color: COLORS.brown,
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                  }}
                >
                  Add
                </button>
              </div>
              {data.flavors.length > 0 && (
                <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
                  {data.flavors.map((f) => (
                    <span
                      key={f}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        padding: '0.2rem 0.3rem 0.2rem 0.6rem',
                        borderRadius: '999px',
                        background: '#f7e6d3',
                        color: COLORS.brown,
                      }}
                    >
                      {f}
                      <button
                        type="button"
                        onClick={() => removeFlavor(f)}
                        aria-label={`Remove ${f}`}
                        style={{
                          border: 'none',
                          background: 'transparent',
                          color: COLORS.brown,
                          cursor: 'pointer',
                          display: 'grid',
                          placeItems: 'center',
                          padding: 0,
                        }}
                      >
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
                {products.map((product) => (
                  <div
                    key={product.id}
                    className="mt-row"
                    style={{
                      border: `1px solid ${COLORS.grid}`,
                      borderRadius: '14px',
                      padding: '0.9rem 1rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '0.75rem',
                    }}
                  >
                    <div style={{ display: 'flex', gap: '0.6rem' }}>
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
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '1rem', color: COLORS.ink, marginBottom: '0.25rem' }}>
                          {product.name}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: COLORS.muted, marginBottom: '0.5rem' }}>
                          {(product.flavors ?? []).length === 0 ? (
                            'No flavors set'
                          ) : (
                            <>
                              <strong style={{ color: COLORS.ink }}>Flavors:</strong>{' '}
                              {(product.flavors ?? []).map((f) => f.name).join(' · ')}
                            </>
                          )}
                        </div>
                        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                          {product.sizes.length === 0 ? (
                            <span style={{ fontSize: '0.78rem', color: COLORS.muted }}>No sizes set</span>
                          ) : (
                            product.sizes.map((s) => {
                              const recipeCount = (s.ingredients ?? []).length;
                              return (
                                <button
                                  key={s.id}
                                  type="button"
                                  onClick={() => openRecipe(product, s)}
                                  title="Set recipe (ingredients used per cup)"
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.3rem',
                                    fontSize: '0.74rem',
                                    fontWeight: 700,
                                    padding: '0.2rem 0.6rem',
                                    borderRadius: '999px',
                                    border: 'none',
                                    cursor: 'pointer',
                                    background: SIZE_BADGE[s.size].bg,
                                    color: SIZE_BADGE[s.size].color,
                                  }}
                                >
                                  {SIZE_LABELS[s.size]} · {formatCurrency(s.price)}
                                  <span style={{ fontWeight: 600, opacity: 0.8 }}>
                                    · {recipeCount > 0 ? `${recipeCount} ing.` : 'no recipe'}
                                  </span>
                                  <Pencil size={10} />
                                </button>
                              );
                            })
                          )}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDelete(product.id)}
                      aria-label="Delete product"
                      title="Delete product"
                      className="mt-del"
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '8px',
                        border: '1px solid #f3d9d4',
                        background: '#fdf1ef',
                        color: COLORS.red,
                        display: 'inline-grid',
                        placeItems: 'center',
                        cursor: 'pointer',
                        flexShrink: 0,
                        transition: 'background 0.2s ease',
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recipe modal */}
      {recipeTarget && (
        <div
          onClick={() => setRecipeTarget(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(43, 29, 18, 0.4)',
            display: 'grid',
            placeItems: 'center',
            zIndex: 50,
            padding: '1rem',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ ...cardStyle, padding: '1.4rem 1.6rem', width: '100%', maxWidth: '440px', maxHeight: '85vh', overflowY: 'auto' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.3rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: COLORS.ink }}>
                Recipe · {recipeTarget.product.name} ({SIZE_LABELS[recipeTarget.size.size]})
              </h3>
              <button
                type="button"
                onClick={() => setRecipeTarget(null)}
                aria-label="Close"
                style={{ border: 'none', background: 'transparent', color: COLORS.muted, cursor: 'pointer', display: 'grid', placeItems: 'center' }}
              >
                <X size={18} />
              </button>
            </div>
            <p style={{ margin: '0 0 1rem', fontSize: '0.8rem', color: COLORS.muted, lineHeight: 1.45 }}>
              Check the ingredients used and enter how much is used in <strong style={{ color: COLORS.ink }}>1 cup</strong> of this
              size. Stock is deducted automatically on every sale.
            </p>

            {ingredients.length === 0 ? (
              <p style={{ fontSize: '0.84rem', color: COLORS.muted }}>No ingredients yet. Add some in Inventory first.</p>
            ) : (
              ingredients.map((ing) => {
                const enabled = ing.id in recipeRows;
                return (
                  <div
                    key={ing.id}
                    className="mt-row"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.6rem',
                      padding: '0.5rem 0.65rem',
                      borderRadius: '10px',
                      border: `1px solid ${COLORS.grid}`,
                      marginBottom: '0.45rem',
                    }}
                  >
                    <input type="checkbox" checked={enabled} onChange={() => toggleRecipeRow(ing.id)} />
                    <span style={{ flex: 1, fontSize: '0.85rem', fontWeight: 600, color: COLORS.ink }}>{ing.name}</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0"
                      value={recipeRows[ing.id] ?? ''}
                      disabled={!enabled}
                      onChange={(e) => setRecipeQty(ing.id, e.target.value)}
                      style={{
                        width: '76px',
                        padding: '0.35rem 0.45rem',
                        borderRadius: '6px',
                        border: `1px solid ${COLORS.grid}`,
                        fontSize: '0.84rem',
                        opacity: enabled ? 1 : 0.5,
                      }}
                    />
                    <span style={{ fontSize: '0.74rem', color: COLORS.muted, width: '42px' }}>{ing.unit}</span>
                  </div>
                );
              })
            )}

            {recipeError && <p style={{ color: COLORS.red, fontSize: '0.78rem', margin: '0.4rem 0 0' }}>{recipeError}</p>}

            <button
              type="button"
              onClick={saveRecipe}
              disabled={recipeSaving}
              style={{
                width: '100%',
                marginTop: '0.9rem',
                padding: '0.75rem',
                background: `linear-gradient(135deg, ${COLORS.line}, ${COLORS.lineEnd})`,
                border: 'none',
                borderRadius: '10px',
                fontWeight: 700,
                color: '#fff',
                fontSize: '0.9rem',
                cursor: recipeSaving ? 'not-allowed' : 'pointer',
                opacity: recipeSaving ? 0.7 : 1,
              }}
            >
              {recipeSaving ? 'Saving…' : 'Save recipe'}
            </button>
          </div>
        </div>
      )}
    </AppLayout>
  );
}