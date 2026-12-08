import { Link } from '@inertiajs/react';
import { ArrowRight, Clock3, Mail, Store, Truck, Wallet } from 'lucide-react';
import type { CSSProperties } from 'react';
import CustomerLayout from '../Layouts/CustomerLayout';
import MenuShowcase from '../Components/MenuShowcase';
import { COLORS, Container, SIZE_INFO, formatCurrency, sortMenu } from '../lib/storefront';
import type { Product } from '../lib/storefront';

const DISPLAY_FONT = "'Fraunces', Georgia, 'Times New Roman', serif";
const BODY_FONT = "'DM Sans', system-ui, -apple-system, 'Segoe UI', sans-serif";

const SIZE_ORDER = ['munti', 'sulit', 'malaki'];

const eyebrowStyle: CSSProperties = {
  fontSize: '0.7rem',
  fontWeight: 700,
  letterSpacing: '0.14em',
  textTransform: 'uppercase',
  color: COLORS.accent,
};

const sectionTitleStyle: CSSProperties = {
  margin: '0.35rem 0 0',
  fontFamily: DISPLAY_FONT,
  fontSize: 'clamp(1.7rem, 3.4vw, 2.4rem)',
  fontWeight: 700,
  letterSpacing: '-0.02em',
  lineHeight: 1.15,
  color: COLORS.title,
};

const FACTS = [
  { icon: Clock3, title: 'Fresh every morning', note: 'Sariwa, laging bagong gawa' },
  { icon: Truck, title: 'Local delivery', note: 'About 20–30 minutes' },
  { icon: Store, title: 'Pick-up or delivery', note: 'Your choice, walang hassle' },
  { icon: Wallet, title: 'Cash or GCash', note: 'Bayad sa paraang gusto mo' },
];

const STEPS = [
  { n: '01', title: 'Pick your cup', text: 'Choose your drink and size: Munti, Sulit or Malaki.' },
  { n: '02', title: 'Choose your flavor', text: 'Add your flavor and quantity, then review your cart.' },
  { n: '03', title: 'Pick-up or delivery', text: 'Tell us where and how to pay. We will confirm your order. Easy lang!' },
];

interface Group {
  name: string;
  sizes: Product[];
  bestSeller: boolean;
  from: number;
}

function groupMenu(menu: Product[]): Group[] {
  const map = new Map<string, Product[]>();
  menu.forEach((p) => map.set(p.name, [...(map.get(p.name) ?? []), p]));

  return Array.from(map, ([name, items]) => {
    const sizes = [...items].sort((a, b) => SIZE_ORDER.indexOf(a.size) - SIZE_ORDER.indexOf(b.size));
    return {
      name,
      sizes,
      bestSeller: sizes.some((s) => SIZE_INFO[s.size]?.bestSeller),
      from: Math.min(...sizes.map((s) => Number(s.price))),
    };
  });
}

export default function Landing({ products }: { products: Product[] }) {
  const groups = groupMenu(sortMenu(products));

  return (
    <CustomerLayout variant="landing" flush>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Fraunces:opsz,wght@9..144,600;9..144,700;9..144,800&display=swap');

        .ld-root { font-family: ${BODY_FONT}; color: ${COLORS.title}; -webkit-font-smoothing: antialiased; }
        .ld-hero { display: grid; grid-template-columns: 1.1fr 0.9fr; gap: 3rem; align-items: center; }
        .ld-facts { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1rem; }
        .ld-steps { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1.2rem; }
        .ld-products { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 1.2rem; }
        .ld-btn { transition: transform 0.15s ease, filter 0.15s ease, box-shadow 0.15s ease; }
        .ld-btn:hover { transform: translateY(-2px); filter: brightness(1.05); }
        .ld-link:hover { color: ${COLORS.title}; }
        .ld-lift { transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease; }
        .ld-lift:hover { transform: translateY(-4px); box-shadow: 0 14px 34px rgba(122, 68, 36, 0.14); }
        .ld-size-row { transition: background 0.15s ease; }
        .ld-size-row:hover { background: #fff6ea; }
        .ld-pick-row { transition: background 0.15s ease; }
        .ld-pick-row:hover { background: #fff6ea; }
        @media (max-width: 960px) {
          .ld-hero { grid-template-columns: 1fr; gap: 2rem; }
          .ld-facts { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .ld-steps { grid-template-columns: 1fr; }
        }
        @media (max-width: 480px) { .ld-facts { grid-template-columns: 1fr; } }
      `}</style>

      <div className="ld-root">
        {/* Hero */}
        <div
          style={{
            background: `radial-gradient(900px 420px at 85% -10%, rgba(240, 160, 48, 0.18), transparent 60%), radial-gradient(700px 360px at -5% 105%, rgba(122, 68, 36, 0.08), transparent 60%)`,
          }}
        >
          <Container style={{ padding: '4rem 1.5rem 3.6rem' }}>
            <div className="ld-hero">
              <div>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    background: '#dcf1e2',
                    color: COLORS.green,
                    borderRadius: 999,
                    padding: '0.35rem 0.9rem',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                  }}
                >
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: COLORS.green }} />
                  Fresh every morning
                </span>

                <h1
                  style={{
                    margin: '1.1rem 0 1rem',
                    fontFamily: DISPLAY_FONT,
                    fontSize: 'clamp(2.6rem, 6vw, 4.3rem)',
                    fontWeight: 800,
                    lineHeight: 1.02,
                    letterSpacing: '-0.035em',
                    color: COLORS.title,
                  }}
                >
                  Warm, silky taho
                  <br />
                  <span style={{ color: COLORS.accent }}>for your day.</span>
                </h1>

                <p style={{ margin: '0 0 1.9rem', fontSize: '1.02rem', lineHeight: 1.7, color: COLORS.muted, maxWidth: 480 }}>
                  Silky soy, chewy sago and golden arnibal. Comfort in a cup, made fresh and delivered around the neighborhood.
                  Tara, order na!
                </p>

                <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
                  <Link
                    href="/menu"
                    className="ld-btn"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.55rem',
                      padding: '0.9rem 1.7rem',
                      borderRadius: 14,
                      background: COLORS.accent,
                      color: COLORS.accentInk,
                      textDecoration: 'none',
                      fontWeight: 700,
                      fontSize: '0.98rem',
                      boxShadow: '0 10px 24px rgba(240, 160, 48, 0.35)',
                    }}
                  >
                    Order now
                    <ArrowRight size={17} />
                  </Link>
                  <a
                    href="#menu"
                    className="ld-link"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: COLORS.brown, textDecoration: 'none', fontWeight: 600, fontSize: '0.92rem' }}
                  >
                    See the full menu
                    <ArrowRight size={15} />
                  </a>
                </div>
              </div>

              {/* Starting prices (live from the Products page) */}
              <div
                style={{
                  background: '#fff',
                  borderRadius: 28,
                  padding: '1.5rem 1.5rem 1.2rem',
                  boxShadow: '0 24px 60px rgba(122, 68, 36, 0.16)',
                  border: '1px solid rgba(240, 217, 192, 0.7)',
                }}
              >
                <div style={eyebrowStyle}>On the menu today</div>
                <div style={{ fontFamily: DISPLAY_FONT, fontSize: '1.5rem', fontWeight: 700, color: COLORS.title, margin: '0.25rem 0 0.9rem' }}>
                  Starting prices
                </div>

                {groups.length === 0 ? (
                  <div style={{ padding: '1.4rem 0', color: COLORS.muted, fontSize: '0.9rem' }}>
                    The menu is being prepared. Please check back soon.
                  </div>
                ) : (
                  <div style={{ display: 'grid' }}>
                    {groups.slice(0, 5).map((g, i) => (
                      <Link
                        key={g.name}
                        href="/menu"
                        className="ld-pick-row"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '1rem',
                          padding: '0.85rem 0.6rem',
                          borderRadius: 12,
                          borderTop: i === 0 ? 'none' : `1px solid ${COLORS.line}`,
                          textDecoration: 'none',
                          color: 'inherit',
                        }}
                      >
                        <span>
                          <span style={{ display: 'block', fontWeight: 700, fontSize: '1rem', color: COLORS.title }}>{g.name}</span>
                          <span style={{ display: 'block', fontSize: '0.76rem', color: COLORS.muted, marginTop: 2 }}>
                            {g.sizes.map((s) => s.size.charAt(0).toUpperCase() + s.size.slice(1)).join(' · ')}
                          </span>
                        </span>
                        <span style={{ textAlign: 'right' }}>
                          <span style={{ display: 'block', fontSize: '0.68rem', color: COLORS.muted }}>from</span>
                          <span style={{ fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: '1.35rem', color: COLORS.brown }}>
                            {formatCurrency(g.from)}
                          </span>
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </Container>
        </div>

        {/* Quick facts */}
        <Container style={{ padding: '0 1.5rem 3.4rem' }}>
          <div className="ld-facts">
            {FACTS.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="ld-lift"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.85rem',
                    background: '#fff',
                    borderRadius: 18,
                    padding: '1rem 1.1rem',
                    border: '1px solid rgba(240, 217, 192, 0.7)',
                    boxShadow: '0 2px 12px rgba(122, 68, 36, 0.06)',
                  }}
                >
                  <span style={{ width: 42, height: 42, borderRadius: 13, background: '#fbe3b0', color: '#a86a10', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                    <Icon size={19} />
                  </span>
                  <span>
                    <span style={{ display: 'block', fontWeight: 700, fontSize: '0.9rem', color: COLORS.title }}>{f.title}</span>
                    <span style={{ display: 'block', fontSize: '0.75rem', color: COLORS.muted, marginTop: 2 }}>{f.note}</span>
                  </span>
                </div>
              );
            })}
          </div>
        </Container>

        {/* Full menu gallery */}
        <section id="menu" style={{ scrollMarginTop: 72 }}>
          <Container style={{ padding: '0.5rem 1.5rem 4rem' }}>
            <MenuShowcase />
          </Container>
        </section>

        {/* How it works */}
        <section style={{ background: '#fff', borderTop: `1px solid ${COLORS.line}`, borderBottom: `1px solid ${COLORS.line}` }}>
          <Container style={{ padding: '3.6rem 1.5rem 3.8rem' }}>
            <div style={{ textAlign: 'center', marginBottom: '2.2rem' }}>
              <div style={eyebrowStyle}>How it works</div>
              <h2 style={sectionTitleStyle}>Order in three easy steps</h2>
            </div>
            <div className="ld-steps">
              {STEPS.map((s) => (
                <div
                  key={s.n}
                  className="ld-lift"
                  style={{
                    background: COLORS.band,
                    borderRadius: 22,
                    padding: '1.6rem 1.5rem',
                    border: `1px solid ${COLORS.line}`,
                  }}
                >
                  <div style={{ fontFamily: DISPLAY_FONT, fontSize: '2.6rem', fontWeight: 800, color: COLORS.accent, lineHeight: 1, opacity: 0.9 }}>{s.n}</div>
                  <h3 style={{ margin: '0.9rem 0 0.4rem', fontSize: '1.12rem', fontWeight: 700, color: COLORS.title }}>{s.title}</h3>
                  <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.6, color: COLORS.muted }}>{s.text}</p>
                </div>
              ))}
            </div>
          </Container>
        </section>

        {/* Quick order */}
        <section id="order" style={{ background: COLORS.band, borderBottom: `1px solid ${COLORS.line}` }}>
          <Container style={{ padding: '3.6rem 1.5rem 4rem' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-end',
                gap: '0.6rem 1rem',
                flexWrap: 'wrap',
                marginBottom: '1.8rem',
              }}
            >
              <div>
                <div style={eyebrowStyle}>Quick order</div>
                <h2 style={sectionTitleStyle}>Pick your cup. Kami na bahala.</h2>
              </div>
              <span style={{ fontSize: '0.82rem', color: COLORS.muted }}>Available today until 6:00 PM</span>
            </div>

            {groups.length === 0 ? (
              <div style={{ background: '#fff', borderRadius: 20, padding: '2rem 1rem', textAlign: 'center', color: COLORS.muted }}>
                The menu is being prepared. Please check back soon.
              </div>
            ) : (
              <div className="ld-products">
                {groups.map((g) => (
                  <article
                    key={g.name}
                    className="ld-lift"
                    style={{
                      background: '#fff',
                      borderRadius: 24,
                      padding: '1.3rem 1.2rem 1rem',
                      border: '1px solid rgba(240, 217, 192, 0.7)',
                      boxShadow: '0 2px 12px rgba(122, 68, 36, 0.06)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.6rem', padding: '0 0.3rem 0.8rem' }}>
                      <h3 style={{ margin: 0, fontFamily: DISPLAY_FONT, fontSize: '1.4rem', fontWeight: 700, color: COLORS.title }}>{g.name}</h3>
                      {g.bestSeller && (
                        <span style={{ background: '#dcf1e2', color: COLORS.green, borderRadius: 999, padding: '0.22rem 0.65rem', fontSize: '0.62rem', fontWeight: 800, letterSpacing: '0.06em', whiteSpace: 'nowrap' }}>
                          BEST SELLER
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'grid' }}>
                      {g.sizes.map((p) => {
                        const info = SIZE_INFO[p.size];
                        return (
                          <div
                            key={p.id}
                            className="ld-size-row"
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '0.8rem',
                              padding: '0.7rem 0.5rem',
                              borderTop: `1px solid ${COLORS.line}`,
                              borderRadius: 10,
                            }}
                          >
                            <span style={{ minWidth: 0 }}>
                              <span style={{ display: 'block', fontWeight: 700, fontSize: '0.92rem', color: COLORS.title, textTransform: 'capitalize' }}>{p.size}</span>
                              <span style={{ display: 'block', fontSize: '0.72rem', color: COLORS.muted, marginTop: 1 }}>
                                {info?.oz} · {info?.vibe}
                              </span>
                            </span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                              <span style={{ fontWeight: 700, fontSize: '1rem', color: COLORS.title }}>{formatCurrency(Number(p.price))}</span>
                              <Link
                                href={`/menu?product=${p.id}`}
                                className="ld-btn"
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.3rem',
                                  padding: '0.38rem 0.85rem',
                                  borderRadius: 999,
                                  background: COLORS.accent,
                                  color: COLORS.accentInk,
                                  textDecoration: 'none',
                                  fontSize: '0.76rem',
                                  fontWeight: 700,
                                }}
                              >
                                Order
                                <ArrowRight size={12} />
                              </Link>
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </Container>
        </section>

        {/* Events */}
        <section style={{ background: `linear-gradient(135deg, ${COLORS.brown}, #4f2a14)`, color: '#fff' }}>
          <Container style={{ padding: '3.4rem 1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
              <div style={{ maxWidth: 620 }}>
                <div style={{ ...eyebrowStyle, color: '#f6c77a' }}>Events</div>
                <h2 style={{ margin: '0.35rem 0 0.6rem', fontFamily: DISPLAY_FONT, fontSize: 'clamp(1.7rem, 3.4vw, 2.4rem)', fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1.15 }}>
                  Book your event with us!
                </h2>
                <p style={{ margin: 0, fontSize: '0.98rem', lineHeight: 1.65, color: 'rgba(255, 255, 255, 0.82)' }}>
                  We accept weddings, birthdays, baptisms, anniversaries, school fairs and any corporate event.
                  Mag-message lang sa amin!
                </p>
              </div>
              <a
                href="mailto:hello@mantaho.ph"
                className="ld-btn"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.55rem',
                  padding: '0.9rem 1.6rem',
                  borderRadius: 14,
                  background: '#fff',
                  color: COLORS.brown,
                  textDecoration: 'none',
                  fontWeight: 700,
                  fontSize: '0.95rem',
                }}
              >
                <Mail size={17} />
                Message us
              </a>
            </div>
          </Container>
        </section>
      </div>
    </CustomerLayout>
  );
}