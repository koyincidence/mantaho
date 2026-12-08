import type { ReactNode } from 'react';

const COLORS = {
    ink: '#2b1d12',
    muted: '#8a7a6c',
    accent: '#e8a33d',
    accentDark: '#d9901f',
};

// Same page frame as Login and Register: background, logo, white card, support link
export default function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
    return (
        <div
            style={{
                minHeight: '100vh',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '2rem 1rem',
                background: 'linear-gradient(160deg, #fdf3e2 0%, #fbe6c9 100%)',
                fontFamily: 'sans-serif',
            }}
        >
            <div
                style={{
                    width: '130px',
                    height: '130px',
                    borderRadius: '50%',
                    background: '#fff',
                    border: `4px solid ${COLORS.accent}`,
                    display: 'grid',
                    placeItems: 'center',
                    marginBottom: '1.75rem',
                    boxShadow: '0 6px 18px rgba(168, 106, 16, 0.18)',
                }}
            >
                <img src="/images/mantaho-logo.png" alt="Mantaho" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
            </div>

            <div
                style={{
                    width: '100%',
                    maxWidth: '420px',
                    background: '#fff',
                    borderRadius: '20px',
                    padding: '2rem 2.25rem',
                    boxShadow: '0 10px 30px rgba(122, 68, 36, 0.12)',
                }}
            >
                <h1 style={{ margin: 0, fontSize: '1.4rem', color: COLORS.ink, textAlign: 'center' }}>{title}</h1>
                {subtitle && (
                    <p style={{ margin: '0.4rem 0 1.5rem', fontSize: '0.85rem', color: COLORS.muted, textAlign: 'center', lineHeight: 1.45 }}>{subtitle}</p>
                )}
                {children}
            </div>

            <div style={{ marginTop: '1.25rem', fontSize: '0.8rem', color: COLORS.muted }}>
                Need help?{' '}
                <a href="mailto:support@mantaho.ph" style={{ color: COLORS.accentDark, textDecoration: 'underline' }}>
                    Contact Mantaho support
                </a>
            </div>
        </div>
    );
}