import { useEffect, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { Coffee } from 'lucide-react';

export type Size = 'munti' | 'sulit' | 'malaki';
export type OrderStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

// A "Product" here is really an orderable menu item — one product_size row.
// id = product_sizes.id (not products.id), since that's what pricing/ordering keys off.
export interface Product {
  id: number;
  product_id: number;
  name: string;
  size: Size;
  price: number | string;
}

export const COLORS = {
  brown: '#7a4424',
  title: '#3b2414',
  footer: '#3b2414',
  ink: '#2b1d12',
  muted: '#8a7a6c',
  line: '#f0e2cc',
  cream: '#fff6ea',
  band: '#f8e8d0',
  accent: '#f0a030',
  accentInk: '#3a2a12',
  mint: '#8fcfa8',
  mintInk: '#14462a',
  green: '#1f7a45',
  red: '#c0392b',
};

export const SIZE_INFO: Record<
  Size,
  { oz: string; vibe: string; tag: string; blurb: string; bestSeller?: boolean }
> = {
  munti: {
    oz: 'Munti',
    vibe: 'Light sweetness',
    tag: 'perfect merienda',
    blurb: 'A quick warm pick-me-up with classic arnibal and sago.',
  },
  sulit: {
    oz: 'Sulit',
    vibe: 'Great everyday',
    tag: 'our crowd favorite',
    blurb: 'Our balanced everyday serving—silky, sweet, and satisfying.',
    bestSeller: true,
  },
  malaki: {
    oz: 'Malaki',
    vibe: 'Extra filling',
    tag: 'extra satisfying',
    blurb: 'A generous cup for slow mornings and long afternoons.',
  },
};

const SIZE_RANK: Record<Size, number> = { munti: 0, sulit: 1, malaki: 2 };

export const cardStyle: CSSProperties = {
  background: '#fff',
  borderRadius: 20,
  boxShadow: '0 2px 12px rgba(122, 68, 36, 0.07)',
  border: '1px solid rgba(240, 217, 192, 0.6)',
};

export function formatCurrency(value: number, decimals = 0): string {
  return `₱${Number(value).toLocaleString('en-PH', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: 2,
  })}`;
}

export function orderCode(id: number): string {
  return `MT-${String(id).padStart(4, '0')}`;
}

export function sortMenu(products: Product[]): Product[] {
  return [...products].sort((a, b) => SIZE_RANK[a.size] - SIZE_RANK[b.size] || a.name.localeCompare(b.name));
}

// Photos: public/images/hero-taho.jpg and public/images/menu/munti.jpg | sulit.jpg | malaki.jpg
export const HERO_IMAGE = '/images/hero-taho.jpg';
export function productPhoto(p: Product): string {
  return `/images/menu/${p.size}.jpg`;
}

export function Container({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return <div style={{ maxWidth: 1120, margin: '0 auto', padding: '0 1.5rem', ...style }}>{children}</div>;
}

// Shows the photo, or a warm placeholder while the file does not exist yet
export function Photo({
  src,
  alt,
  radius = 20,
  style,
}: {
  src: string;
  alt: string;
  radius?: number;
  style?: CSSProperties;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        style={{
          borderRadius: radius,
          background: 'linear-gradient(135deg, #fbe3b0, #f0a030 55%, #7a4424)',
          display: 'grid',
          placeItems: 'center',
          color: 'rgba(255, 255, 255, 0.9)',
          ...style,
        }}
      >
        <Coffee size={28} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      style={{ display: 'block', objectFit: 'cover', borderRadius: radius, ...style }}
    />
  );
}

/* ---------- Cart (saved in this browser) ---------- */

const CART_KEY = 'mantaho-cart';
const CART_EVENT = 'mantaho-cart-change';

export interface CartLine {
  productId: number; // a product_size id
  quantity: number;
}

function readCart(): CartLine[] {
  try {
    const raw = JSON.parse(window.localStorage.getItem(CART_KEY) ?? '[]');
    return Array.isArray(raw)
      ? raw.filter((l) => Number.isInteger(l?.productId) && Number.isInteger(l?.quantity) && l.quantity > 0)
      : [];
  } catch {
    return [];
  }
}

function writeCart(lines: CartLine[]) {
  try {
    window.localStorage.setItem(CART_KEY, JSON.stringify(lines));
  } catch {
    // storage unavailable: the cart still works until the page is closed
  }
  window.dispatchEvent(new Event(CART_EVENT));
}

export function useCart() {
  const [lines, setLines] = useState<CartLine[]>(readCart);

  useEffect(() => {
    const sync = () => setLines(readCart());
    window.addEventListener(CART_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(CART_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  function commit(next: CartLine[]) {
    setLines(next);
    writeCart(next);
  }

  return {
    lines,
    count: lines.reduce((sum, l) => sum + l.quantity, 0),
    add(productId: number, quantity: number) {
      const found = lines.find((l) => l.productId === productId);
      commit(
        found
          ? lines.map((l) =>
              l.productId === productId ? { ...l, quantity: Math.min(99, l.quantity + quantity) } : l,
            )
          : [...lines, { productId, quantity: Math.min(99, quantity) }],
      );
    },
    setQuantity(productId: number, quantity: number) {
      commit(
        quantity <= 0
          ? lines.filter((l) => l.productId !== productId)
          : lines.map((l) => (l.productId === productId ? { ...l, quantity: Math.min(99, quantity) } : l)),
      );
    },
    remove(productId: number) {
      commit(lines.filter((l) => l.productId !== productId));
    },
    replace(next: CartLine[]) {
      commit(next);
    },
    clear() {
      commit([]);
    },
  };
}