import { Link, router, usePage } from '@inertiajs/react';
import { ReactNode, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Banknote,
  Warehouse,
  ListChecks,
  ClipboardList,
  Receipt,
  UserCog,
  LogOut,
  Coffee,
  Bean,
  Menu,
  X,
} from 'lucide-react';

interface AppLayoutProps {
  children: ReactNode;
}

type BadgeKey = 'orders' | 'inventory';

interface Badges {
  orders: number; // pending online orders
  inventory: number; // low-stock ingredients
}

const navItems: {
  href: string;
  label: string;
  icon: typeof Coffee;
  roles: string[];
  badgeKey?: BadgeKey;
}[] = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'staff'] },
  { href: '/sales', label: 'Sales', icon: Banknote, roles: ['admin', 'staff'] },
  { href: '/products', label: 'Products', icon: Coffee, roles: ['admin'] },
  { href: '/ingredients', label: 'Inventory', icon: Warehouse, roles: ['admin', 'staff'], badgeKey: 'inventory' },
  { href: '/orders', label: 'Online Orders', icon: ListChecks, roles: ['admin', 'staff'], badgeKey: 'orders' },
  { href: '/expenses', label: 'Expenses', icon: Receipt, roles: ['admin'] },
  { href: '/reports', label: 'Reports', icon: ClipboardList, roles: ['admin'] },
  { href: '/profile', label: 'Profile', icon: UserCog, roles: ['admin', 'staff'] },
];

// ====== LOGO SA TAAS ======
// Ilagay ang image sa public/images/ at palitan ang filename dito.
// Kapag nagpalit ng laman pero pareho ang filename, dagdagan ang LOGO_VERSION
// para hindi ma-cache ang lumang logo.
const LOGO_FILE = 'mantaho-logo.png';
const LOGO_VERSION = 1;
const LOGO_SRC = `/images/${LOGO_FILE}?v=${LOGO_VERSION}`;
const LOGO_ROUND = true; // true = bilog, false = original na hugis (para sa wide/rectangle na logo)

// Palitan ang name dito para sa dalawang logo sa baba
const logoBadges = [
  { src: '/images/badge1.png', name: 'College of Information Technology' },
  { src: '/images/badge2.png', name: 'Mantaho by Manong Engken' },
];

const COLORS = {
  sidebar: '#7a4424',
  page: '#fff6ea',
  ink: '#2b1d12',
  logout: '#ff3b30',
};

const WIDTH_EXPANDED = 240;
const WIDTH_COLLAPSED = 76;
const TOGGLE_SIZE = 34;
const STORAGE_KEY = 'sidebar-collapsed';
const BADGE_REFRESH_MS = 30000; // i-refresh ang badges kada 30 seconds
const MOBILE_QUERY = '(max-width: 860px)'; // tablet/phone: sidebar becomes a slide-in drawer
const TOPBAR_HEIGHT = 56;

// Global na responsive rules para sa laman ng lahat ng admin/staff pages.
// Naka-inline style ang karamihan ng pages, kaya inaabot dito gamit ang attribute selectors.
const RESPONSIVE_CSS = `
  .app-main img, .app-main svg, .app-main canvas { max-width: 100%; }
  .app-main input, .app-main select, .app-main textarea { max-width: 100%; box-sizing: border-box; }

  @media (max-width: 860px) {
    .app-main { overflow-x: hidden; }
    .app-main h1 { font-size: 1.45rem !important; line-height: 1.2; }

    /* Multi-column grids -> 1 column */
    .app-main [style*="grid-template-columns"]:not([style*="auto-fit"]):not([style*="auto-fill"]) {
      grid-template-columns: minmax(0, 1fr) !important;
    }
    /* Stat/KPI rows (3+ columns) -> 2 columns para hindi sobrang haba */
    .app-main [style*="repeat(3"]:not([style*="auto-fit"]):not([style*="auto-fill"]), .app-main [style*="repeat(4"]:not([style*="auto-fit"]):not([style*="auto-fill"]), .app-main [style*="repeat(5"]:not([style*="auto-fit"]):not([style*="auto-fill"]), .app-main [style*="repeat(6"]:not([style*="auto-fit"]):not([style*="auto-fill"]) {
      grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    }
    /* auto-fit grids: mas maliit na minimum para magkasya sa phone */
    .app-main [style*="auto-fit"], .app-main [style*="auto-fill"] {
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)) !important;
    }
    /* Mga grid item ay hindi dapat lumampas */
    .app-main [style*="display: grid"] > * { min-width: 0; }

    /* Header rows (title kaliwa, buttons kanan) -> pwedeng bumaba */
    .app-main [style*="justify-content: space-between"] { flex-wrap: wrap; gap: 0.6rem; }

    /* Tables -> pwedeng i-swipe pakaliwa/pakanan */
    .app-main table { display: block; max-width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; white-space: nowrap; }

    /* Cards: mas maliit na padding */
    .app-main section, .app-main article { max-width: 100%; }
    .app-main [style*="padding: 1.3rem"], .app-main [style*="padding: 1.25rem"], .app-main [style*="padding: 1.5rem"] { padding: 1rem !important; }

    /* Fixed-position modals/sheets: laging kasya sa screen */
    .app-main [style*="position: fixed"] > div { max-width: 94vw; }
  }

  @media (max-width: 480px) {
    .app-main [style*="repeat(3"]:not([style*="auto-fit"]):not([style*="auto-fill"]), .app-main [style*="repeat(4"]:not([style*="auto-fit"]):not([style*="auto-fill"]), .app-main [style*="repeat(5"]:not([style*="auto-fit"]):not([style*="auto-fill"]), .app-main [style*="repeat(6"]:not([style*="auto-fit"]):not([style*="auto-fill"]) {
      grid-template-columns: minmax(0, 1fr) !important;
    }
  }
`;

function isActive(currentUrl: string, href: string): boolean {
  const path = currentUrl.split('?')[0];
  return path === href || path.startsWith(`${href}/`);
}

export default function AppLayout({ children }: AppLayoutProps) {
  const { url, props } = usePage<{ auth: { user: { role?: string } | null }; badges?: Badges }>();
  const role = props.auth?.user?.role ?? 'staff'; // least privilege kapag walang role
  const visibleNav = navItems.filter((item) => item.roles.includes(role));
  const badges: Badges = props.badges ?? { orders: 0, inventory: 0 };
  const [collapsedPref, setCollapsedPref] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  // Sa mobile laging expanded ang drawer; ang collapse toggle ay desktop lang
  const collapsed = !isMobile && collapsedPref;

  // Read saved state after mount (safe for SSR, no hydration mismatch)
  useEffect(() => {
    try {
      setCollapsedPref(localStorage.getItem(STORAGE_KEY) === '1');
    } catch {
      /* ignore */
    }
  }, []);

  // Kusang i-refresh ang badges (para lumabas ang bagong online order nang hindi nag-re-reload)
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        router.reload({ only: ['badges'] });
      }
    }, BADGE_REFRESH_MS);
    return () => window.clearInterval(id);
  }, []);

  function toggleSidebar() {
    setCollapsedPref((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
      } catch {
        /* ignore */
      }
      return next;
    });
  }

  // Sundan ang laki ng screen
  useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY);
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Isara ang drawer kapag lumipat ng page o lumaki ang screen
  useEffect(() => {
    setDrawerOpen(false);
  }, [url, isMobile]);

  // Esc para isara ang drawer
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawerOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  const badgeSize = collapsed ? '32px' : '40px';
  const totalBadges = visibleNav.reduce((sum, item) => sum + (item.badgeKey ? badges[item.badgeKey] : 0), 0);

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: 'sans-serif', background: COLORS.page }}>
      {/* Mobile top bar */}
      {isMobile && (
        <header
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            height: `${TOPBAR_HEIGHT}px`,
            background: COLORS.sidebar,
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            padding: '0 1rem',
            zIndex: 30,
            boxShadow: '0 2px 10px rgba(0, 0, 0, 0.18)',
          }}
        >
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            style={{ position: 'relative', background: 'none', border: 'none', color: '#fff', padding: 4, display: 'grid', placeItems: 'center', cursor: 'pointer' }}
          >
            <Menu size={26} />
            {totalBadges > 0 && (
              <span
                style={{ position: 'absolute', top: 0, right: 0, width: 10, height: 10, borderRadius: '50%', background: COLORS.logout, border: `2px solid ${COLORS.sidebar}` }}
              />
            )}
          </button>
          <img
            src={LOGO_SRC}
            alt=""
            style={
              LOGO_ROUND
                ? { width: 32, height: 32, borderRadius: '50%', objectFit: 'cover' }
                : { height: 32, width: 'auto', maxWidth: 80, objectFit: 'contain' }
            }
          />
          <span style={{ fontWeight: 700, fontSize: '1.15rem' }}>Mantaho</span>
        </header>
      )}

      {/* Mobile overlay */}
      {isMobile && drawerOpen && (
        <div
          onClick={() => setDrawerOpen(false)}
          aria-hidden="true"
          style={{ position: 'fixed', inset: 0, background: 'rgba(43, 29, 18, 0.5)', zIndex: 39 }}
        />
      )}

      {/* Wrapper: sticky + not clipped, so the round toggle can sit on the sidebar edge.
          Sa mobile: fixed na drawer na lumalabas mula sa kaliwa. */}
      <div
        style={
          isMobile
            ? {
                position: 'fixed',
                top: 0,
                left: 0,
                height: '100dvh',
                width: `min(${WIDTH_EXPANDED + 20}px, 85vw)`,
                transform: drawerOpen ? 'translateX(0)' : 'translateX(-105%)',
                transition: 'transform 0.25s ease',
                zIndex: 40,
              }
            : {
                position: 'sticky',
                top: 0,
                height: '100vh',
                width: collapsed ? `${WIDTH_COLLAPSED}px` : `${WIDTH_EXPANDED}px`,
                flexShrink: 0,
                transition: 'width 0.2s ease',
                zIndex: 20,
              }
        }
      >
        <aside
          style={{
            width: '100%',
            height: '100%',
            background: COLORS.sidebar,
            color: '#fff',
            padding: collapsed ? '1.5rem 0.75rem' : '1.5rem 1.25rem',
            display: 'flex',
            flexDirection: 'column',
            overflow: isMobile ? undefined : 'hidden',
            overflowX: isMobile ? 'hidden' : undefined,
            overflowY: isMobile ? 'auto' : undefined,
            boxSizing: 'border-box',
            transition: 'padding 0.2s ease',
          }}
        >
          {isMobile && (
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close menu"
              style={{ alignSelf: 'flex-end', background: 'none', border: 'none', color: '#fff', cursor: 'pointer', padding: 4, marginBottom: '0.5rem' }}
            >
              <X size={22} />
            </button>
          )}

          {/* Brand */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: collapsed ? 'center' : 'flex-start',
              gap: '0.75rem',
              paddingBottom: '1rem',
              marginBottom: '1.75rem',
              borderBottom: '2px solid rgba(255, 255, 255, 0.9)',
            }}
          >
            <img
              src={LOGO_SRC}
              alt="Mantaho Logo"
              style={
                LOGO_ROUND
                  ? {
                      width: '48px',
                      height: '48px',
                      borderRadius: '50%',
                      objectFit: 'cover',
                      flexShrink: 0,
                    }
                  : {
                      height: '48px',
                      width: 'auto',
                      maxWidth: collapsed ? '52px' : '120px',
                      objectFit: 'contain',
                      flexShrink: 0,
                    }
              }
            />
            {!collapsed && (
              <div style={{ lineHeight: 1.2, whiteSpace: 'nowrap' }}>
                <div style={{ fontWeight: 700, fontSize: '1.3rem' }}>Mantaho</div>
                <div style={{ fontSize: '0.7rem', opacity: 0.8 }}>EST. 2025</div>
              </div>
            )}
          </div>

          {/* Navigation */}
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1 }}>
            {visibleNav.map((item) => {
              const Icon = item.icon;
              const active = isActive(url, item.href);
              const count = item.badgeKey ? badges[item.badgeKey] : 0;
              const countLabel = count > 99 ? '99+' : String(count);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed ? (count > 0 ? `${item.label} (${count})` : item.label) : undefined}
                  aria-label={count > 0 ? `${item.label}, ${count} new` : item.label}
                  aria-current={active ? 'page' : undefined}
                  style={{
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: collapsed ? 'center' : 'flex-start',
                    gap: '0.75rem',
                    color: active ? COLORS.ink : '#fff',
                    background: active ? '#fff' : 'transparent',
                    fontWeight: 700,
                    textDecoration: 'none',
                    padding: collapsed ? '0.7rem 0' : '0.6rem 0.9rem',
                    borderRadius: '10px',
                    fontSize: '1rem',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <Icon size={collapsed ? 22 : 19} style={{ flexShrink: 0 }} />
                  {!collapsed && item.label}
                  {count > 0 && (
                    <span
                      style={
                        collapsed
                          ? {
                              position: 'absolute',
                              top: '2px',
                              right: '8px',
                              minWidth: '18px',
                              height: '18px',
                              padding: '0 5px',
                              boxSizing: 'border-box',
                              borderRadius: '999px',
                              background: COLORS.logout,
                              color: '#fff',
                              fontSize: '0.65rem',
                              fontWeight: 700,
                              display: 'grid',
                              placeItems: 'center',
                              border: `2px solid ${COLORS.sidebar}`,
                            }
                          : {
                              marginLeft: 'auto',
                              minWidth: '22px',
                              height: '22px',
                              padding: '0 7px',
                              boxSizing: 'border-box',
                              borderRadius: '999px',
                              background: COLORS.logout,
                              color: '#fff',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              display: 'grid',
                              placeItems: 'center',
                            }
                      }
                    >
                      {countLabel}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Log out */}
          <Link
            href="/logout"
            method="post"
            as="button"
            title={collapsed ? 'Log out' : undefined}
            aria-label="Log out"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: collapsed ? 'center' : 'flex-start',
              gap: '0.75rem',
              color: COLORS.logout,
              fontWeight: 700,
              fontSize: '1rem',
              padding: collapsed ? '0.7rem 0' : '0.6rem 0.9rem',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              width: '100%',
              textAlign: 'left',
              marginBottom: '1rem',
              whiteSpace: 'nowrap',
            }}
          >
            <LogOut size={collapsed ? 22 : 19} style={{ flexShrink: 0 }} />
            {!collapsed && 'Log out'}
          </Link>

          {/* Badges */}
          <div
            style={{
              display: 'flex',
              flexDirection: collapsed ? 'column' : 'row',
              alignItems: collapsed ? 'center' : 'flex-start',
              justifyContent: 'center',
              gap: collapsed ? '0.5rem' : '0.75rem',
              paddingTop: '0.75rem',
              borderTop: '2px solid rgba(255, 255, 255, 0.9)',
            }}
          >
            {logoBadges.map((badge) => (
              <div
                key={badge.src}
                title={collapsed ? badge.name : undefined}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '0.3rem',
                  width: collapsed ? 'auto' : '80px',
                }}
              >
                <img
                  src={badge.src}
                  alt={badge.name}
                  style={{ width: badgeSize, height: badgeSize, borderRadius: '50%' }}
                />
                {!collapsed && (
                  <span
                    style={{
                      fontSize: '0.68rem',
                      fontWeight: 600,
                      lineHeight: 1.2,
                      textAlign: 'center',
                      opacity: 0.9,
                    }}
                  >
                    {badge.name}
                  </span>
                )}
              </div>
            ))}
          </div>
        </aside>

        {/* Round bean toggle — sits right on the edge between sidebar and content (desktop lang) */}
        {!isMobile && (
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          style={{
            position: 'absolute',
            top: '2rem',
            right: `-${TOGGLE_SIZE / 2}px`,
            width: `${TOGGLE_SIZE}px`,
            height: `${TOGGLE_SIZE}px`,
            borderRadius: '50%',
            border: `3px solid ${COLORS.page}`,
            background: COLORS.sidebar,
            color: '#fff',
            display: 'grid',
            placeItems: 'center',
            padding: 0,
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.2)',
          }}
        >
          <Bean size={16} />
        </button>
        )}
      </div>

      <style>{RESPONSIVE_CSS}</style>

      <main
        className="app-main"
        style={{
          flex: 1,
          minWidth: 0,
          padding: isMobile ? `${TOPBAR_HEIGHT + 16}px 1rem 1.5rem` : '2rem',
        }}
      >
        {children}
      </main>
    </div>
  );
}