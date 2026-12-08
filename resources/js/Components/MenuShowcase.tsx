import { useEffect, useState } from 'react';
import { Download, Maximize2, X, Milk, Soup } from 'lucide-react';
import type { CSSProperties } from 'react';

type MenuKey = 'soya' | 'taho';

interface MenuSheet {
    key: MenuKey;
    label: string;
    caption: string;
    image: string;
    alt: string;
    icon: typeof Milk;
}

// Ilagay ang dalawang larawan sa: public/images/menu/
const SHEETS: MenuSheet[] = [
    {
        key: 'soya',
        label: 'Pure Soya & Drinks',
        caption: 'Pure Soya, Flavored Soya, Cheesecake, Soya Shake, Specials, Series, Coffee & Matcha, plus all the add-ons.',
        image: '/images/menu/menu-soya.jpg',
        alt: 'Mantaho menu: Pure Soya, Flavored Soya, Cheesecake, Soya Shake, Specials, Series, Coffee and Matcha',
        icon: Milk,
    },
    {
        key: 'taho',
        label: 'Taho',
        caption: 'Taho Classic (silken tofu, arnibal and sago) and Flavored Taho in 8oz, 12oz and 16oz.',
        image: '/images/menu/menu-taho.jpg',
        alt: 'Mantaho menu: Taho Classic and Flavored Taho in 8oz, 12oz and 16oz',
        icon: Soup,
    },
];

const COLORS = {
    brown: '#7a4424',
    brownDark: '#4f2a14',
    ink: '#2b1d12',
    muted: '#8a7a6c',
    line: '#f0a030',
    lineEnd: '#d9822b',
    grid: '#f0e2cc',
};

const cardStyle: CSSProperties = {
    background: '#fff',
    borderRadius: '24px',
    boxShadow: '0 2px 12px rgba(122, 68, 36, 0.07)',
    border: '1px solid rgba(240, 217, 192, 0.6)',
};

/**
 * Modern menu gallery para sa customer side.
 * Gamitin kahit saan: <MenuShowcase />
 */
export default function MenuShowcase() {
    const [active, setActive] = useState<MenuKey>('soya');
    const [open, setOpen] = useState(false);
    const [zoomed, setZoomed] = useState(false);

    const sheet = SHEETS.find((s) => s.key === active) ?? SHEETS[0];

    // Esc to close + lock page scroll while lightbox is open
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeLightbox();
        window.addEventListener('keydown', onKey);
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            window.removeEventListener('keydown', onKey);
            document.body.style.overflow = prev;
        };
    }, [open]);

    function closeLightbox() {
        setOpen(false);
        setZoomed(false);
    }

    return (
        <section aria-labelledby="mt-menu-title" style={{ maxWidth: '1100px', margin: '0 auto', fontFamily: "'DM Sans', system-ui, sans-serif" }}>
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Fraunces:opsz,wght@9..144,600;9..144,700;9..144,800&display=swap');
                .mt-menu-tab { transition: all 0.2s ease; }
                .mt-menu-tab:hover { color: ${COLORS.brown}; }
                .mt-menu-frame { position: relative; display: block; width: 100%; padding: 0; border: 0; background: none; cursor: zoom-in; border-radius: 18px; overflow: hidden; }
                .mt-menu-frame img { display: block; width: 100%; height: auto; transition: transform 0.5s ease; }
                .mt-menu-frame:hover img { transform: scale(1.025); }
                .mt-menu-frame .mt-menu-hint { opacity: 0; transform: translateY(6px); transition: all 0.25s ease; }
                .mt-menu-frame:hover .mt-menu-hint, .mt-menu-frame:focus-visible .mt-menu-hint { opacity: 1; transform: translateY(0); }
                .mt-menu-frame:focus-visible { outline: 3px solid ${COLORS.line}; outline-offset: 3px; }
                .mt-menu-dl { transition: transform 0.2s ease, box-shadow 0.2s ease; }
                .mt-menu-dl:hover { transform: translateY(-2px); box-shadow: 0 8px 20px rgba(122, 68, 36, 0.22); }
                @media (hover: none) { .mt-menu-frame .mt-menu-hint { opacity: 1; transform: none; } }
                @keyframes mtMenuFade { from { opacity: 0; } to { opacity: 1; } }
            `}</style>

            {/* Header */}
            <div style={{ textAlign: 'center', marginBottom: '1.4rem' }}>
                <div
                    style={{
                        display: 'inline-block',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        letterSpacing: '0.12em',
                        textTransform: 'uppercase',
                        color: COLORS.lineEnd,
                        background: '#fdf1de',
                        borderRadius: '999px',
                        padding: '0.3rem 0.85rem',
                        marginBottom: '0.7rem',
                    }}
                >
                    Our menu
                </div>
                <h2 id="mt-menu-title" style={{ margin: 0, fontFamily: "'Fraunces', Georgia, serif", fontSize: 'clamp(1.7rem, 4vw, 2.4rem)', fontWeight: 700, letterSpacing: '-0.02em', color: COLORS.ink }}>
                    What are you craving today?
                </h2>
                <p style={{ margin: '0.5rem auto 0', maxWidth: '520px', fontSize: '0.9rem', color: COLORS.muted }}>
                    Tap the menu to zoom in. Pili ka na, then order below.
                </p>
            </div>

            {/* Tabs */}
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.2rem' }}>
                <div role="tablist" aria-label="Menu categories" style={{ display: 'inline-flex', background: '#f7e6d3', borderRadius: '999px', padding: '4px', maxWidth: '100%' }}>
                    {SHEETS.map((s) => {
                        const Icon = s.icon;
                        const isActive = s.key === active;
                        return (
                            <button
                                key={s.key}
                                role="tab"
                                aria-selected={isActive}
                                className="mt-menu-tab"
                                onClick={() => setActive(s.key)}
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.45rem',
                                    border: 'none',
                                    cursor: 'pointer',
                                    padding: '0.55rem 1.15rem',
                                    borderRadius: '999px',
                                    fontSize: '0.85rem',
                                    fontWeight: 700,
                                    whiteSpace: 'nowrap',
                                    background: isActive ? '#fff' : 'transparent',
                                    color: isActive ? COLORS.brown : COLORS.muted,
                                    boxShadow: isActive ? '0 1px 4px rgba(122, 68, 36, 0.18)' : 'none',
                                }}
                            >
                                <Icon size={15} />
                                {s.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Menu card */}
            <div style={{ ...cardStyle, padding: 'clamp(0.6rem, 2vw, 1.1rem)' }}>
                <button
                    type="button"
                    className="mt-menu-frame"
                    onClick={() => setOpen(true)}
                    aria-label={`Zoom in: ${sheet.label}`}
                >
                    <img key={sheet.key} src={sheet.image} alt={sheet.alt} loading="lazy" style={{ animation: 'mtMenuFade 0.35s ease' }} />
                    <span
                        className="mt-menu-hint"
                        style={{
                            position: 'absolute',
                            right: '0.9rem',
                            bottom: '0.9rem',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.4rem',
                            background: 'rgba(43, 29, 18, 0.82)',
                            color: '#fff',
                            borderRadius: '999px',
                            padding: '0.45rem 0.9rem',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            backdropFilter: 'blur(4px)',
                        }}
                    >
                        <Maximize2 size={14} />
                        Zoom in
                    </span>
                </button>

                <div
                    style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '0.75rem',
                        padding: '0.9rem 0.6rem 0.4rem',
                    }}
                >
                    <p style={{ margin: 0, flex: '1 1 260px', fontSize: '0.84rem', color: COLORS.muted, lineHeight: 1.5 }}>{sheet.caption}</p>
                    <a
                        href={sheet.image}
                        download
                        className="mt-menu-dl"
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.4rem',
                            padding: '0.55rem 1.05rem',
                            borderRadius: '999px',
                            background: `linear-gradient(135deg, ${COLORS.line}, ${COLORS.lineEnd})`,
                            color: '#fff',
                            fontSize: '0.8rem',
                            fontWeight: 700,
                            textDecoration: 'none',
                        }}
                    >
                        <Download size={14} />
                        Save menu
                    </a>
                </div>
            </div>

            {/* Lightbox */}
            {open && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label={sheet.label}
                    onClick={closeLightbox}
                    style={{
                        position: 'fixed',
                        inset: 0,
                        zIndex: 1000,
                        background: 'rgba(30, 18, 10, 0.88)',
                        backdropFilter: 'blur(6px)',
                        overflow: 'auto',
                        animation: 'mtMenuFade 0.2s ease',
                        padding: '3.5rem 1rem 1.5rem',
                        textAlign: 'center',
                    }}
                >
                    <button
                        type="button"
                        onClick={closeLightbox}
                        aria-label="Close"
                        style={{
                            position: 'fixed',
                            top: '0.9rem',
                            right: '0.9rem',
                            width: '42px',
                            height: '42px',
                            borderRadius: '50%',
                            border: 'none',
                            background: '#fff',
                            color: COLORS.ink,
                            display: 'grid',
                            placeItems: 'center',
                            cursor: 'pointer',
                            zIndex: 1001,
                        }}
                    >
                        <X size={20} />
                    </button>
                    <img
                        src={sheet.image}
                        alt={sheet.alt}
                        onClick={(e) => {
                            e.stopPropagation();
                            setZoomed((z) => !z);
                        }}
                        style={{
                            width: zoomed ? 'min(2000px, 220vw)' : 'min(1200px, 100%)',
                            maxWidth: zoomed ? 'none' : '100%',
                            height: 'auto',
                            borderRadius: zoomed ? '8px' : '16px',
                            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.45)',
                            cursor: zoomed ? 'zoom-out' : 'zoom-in',
                            transition: 'width 0.25s ease',
                        }}
                    />
                    <div style={{ marginTop: '0.8rem', fontSize: '0.78rem', color: 'rgba(255, 255, 255, 0.7)' }}>
                        {zoomed ? 'Tap again to zoom out' : 'Tap the image to zoom'} · Esc to close
                    </div>
                </div>
            )}
        </section>
    );
}