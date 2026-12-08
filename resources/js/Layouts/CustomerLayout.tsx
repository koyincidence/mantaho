import { Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { ArrowRight, LogOut, ShoppingBag } from 'lucide-react';
import { COLORS, Container, useCart } from '../lib/storefront';

type SharedProps = { auth?: { user?: { name?: string } | null } };

const links = [
  { href: '/menu', label: 'Menu', match: ['/', '/menu'] },
  { href: '/my-orders', label: 'My orders', match: ['/my-orders'] },
];

function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

interface CustomerLayoutProps {
  children: ReactNode;
  variant?: 'landing' | 'shop';
  flush?: boolean;
}

export default function CustomerLayout({ children, variant = 'shop', flush = false }: CustomerLayoutProps) {
  const { url, props } = usePage<SharedProps>();
  const user = props.auth?.user ?? null;
  const path = url.split('?')[0].split('#')[0];
  const { count } = useCart();

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        background: COLORS.cream,
        fontFamily: 'sans-serif',
        color: COLORS.ink,
      }}
    >
      <style>{`
        .cl-link { transition: color 0.15s ease; }
        .cl-link:hover { color: ${COLORS.title} !important; }
        .cl-cta { transition: transform 0.15s ease, filter 0.15s ease; }
        .cl-cta:hover { transform: translateY(-1px); filter: brightness(1.06); }
        @media (max-width: 560px) { .cl-nav { display: none !important; } }
      `}</style>

      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 20,
          background: 'rgba(255, 253, 249, 0.94)',
          backdropFilter: 'blur(10px)',
          borderBottom: '1px solid #e8d6bd',
          boxShadow: '0 1px 0 rgba(122, 68, 36, 0.05)',
        }}
      >
        <Container
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
            padding: '0.75rem 1.5rem',
          }}
        >
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', textDecoration: 'none', color: COLORS.title }}>
            <img src="/images/mantaho-logo.png" alt="" style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover' }} />
            <span style={{ fontWeight: 800, fontSize: '1.1rem', letterSpacing: '-0.01em' }}>Mantaho</span>
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1.4rem' }}>
            <nav className="cl-nav" style={{ display: 'flex', gap: '1.4rem' }}>
              {links.map((l) => {
                const active = l.match.includes(path);
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    className="cl-link"
                    aria-current={active ? 'page' : undefined}
                    style={{
                      textDecoration: 'none',
                      fontSize: '0.84rem',
                      fontWeight: active ? 700 : 500,
                      color: active ? COLORS.title : COLORS.muted,
                    }}
                  >
                    {l.label}
                  </Link>
                );
              })}
            </nav>

            {variant === 'landing' ? (
              <Link
                href="/menu"
                className="cl-cta"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.5rem 1rem',
                  borderRadius: 999,
                  background: COLORS.accent,
                  color: COLORS.accentInk,
                  textDecoration: 'none',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                }}
              >
                Order Now
                <ArrowRight size={14} />
              </Link>
            ) : (
              <Link
                href="/menu"
                aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.4rem 0.85rem',
                  borderRadius: 999,
                  background: '#dcf1e2',
                  color: COLORS.green,
                  textDecoration: 'none',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                }}
              >
                <ShoppingBag size={14} />
                {count} {count === 1 ? 'item' : 'items'}
              </Link>
            )}

            {user && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <span
                  title={user.name}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    background: `linear-gradient(135deg, ${COLORS.accent}, ${COLORS.brown})`,
                    color: '#fff',
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: '0.68rem',
                    fontWeight: 700,
                  }}
                >
                  {initials(user.name ?? 'C')}
                </span>
                <Link
                  href="/logout"
                  method="post"
                  as="button"
                  aria-label="Log out"
                  title="Log out"
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 10,
                    border: `1px solid ${COLORS.line}`,
                    background: '#fff',
                    color: COLORS.red,
                    display: 'grid',
                    placeItems: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <LogOut size={14} />
                </Link>
              </div>
            )}
          </div>
        </Container>
      </header>

      <main style={{ flex: 1 }}>
        {flush ? children : <Container style={{ padding: '2rem 1.5rem 3.5rem' }}>{children}</Container>}
      </main>

      <footer style={{ background: COLORS.footer, color: 'rgba(255, 246, 234, 0.85)' }}>
        <Container
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem 1.5rem',
            flexWrap: 'wrap',
            padding: '1.1rem 1.5rem',
            fontSize: '0.74rem',
          }}
        >
          <strong style={{ color: '#fff' }}>Mantaho • Taho, made with care</strong>
          <span>Daily 5:00 AM–6:00 PM · Local pickup &amp; delivery</span>
          <span>hello@mantaho.ph</span>
        </Container>
      </footer>
    </div>
  );
}