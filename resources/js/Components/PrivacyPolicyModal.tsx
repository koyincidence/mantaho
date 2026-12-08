import { useEffect } from 'react';
import { X, ShieldCheck } from 'lucide-react';

interface PrivacyPolicyModalProps {
    open: boolean;
    onClose: () => void;
}

const COLORS = {
    ink: '#2b1d12',
    muted: '#8a7a6c',
    accent: '#e8a33d',
    accentDark: '#d9901f',
    grid: '#f0e2cc',
    noteBg: '#e3f5e9',
    noteText: '#1f7a45',
};

const SECTIONS: { title: string; body: string[] }[] = [
    {
        title: 'What we collect',
        body: [
            'Account details: your name, email address and password (stored only in encrypted form).',
            'Order details: what you ordered, payment method (cash or GCash), and, for delivery orders, your delivery address, contact number and map location.',
            'Basic activity records, such as your order history and order status updates.',
        ],
    },
    {
        title: 'Why we collect it',
        body: [
            'To create and secure your account, prepare and deliver your orders, and notify you about your order status.',
            'To keep sales and inventory records for the shop.',
            'We collect only what we need for these purposes.',
        ],
    },
    {
        title: 'Who can see your data',
        body: [
            'Only the shop owner and authorized staff can see your orders and delivery details, and only to fulfil your order.',
            'We do not sell your personal data. We do not share it with others unless the law requires it.',
        ],
    },
    {
        title: 'How long we keep it',
        body: [
            'We keep your account and order records while your account is active. You may ask us to delete your account at any time. Sales records needed for the shop’s bookkeeping may be kept without your personal details where possible.',
        ],
    },
    {
        title: 'How we protect it',
        body: [
            'Passwords are hashed, access is limited by role (customer, staff, owner), and sign-in is required to view orders and financial data.',
        ],
    },
    {
        title: 'Your rights',
        body: [
            'Under the Data Privacy Act of 2012 (RA 10173) you have the right to be informed, to access your data, to correct it, to object to its processing, to ask for it to be erased or blocked, to data portability, and to file a complaint with the National Privacy Commission (privacy.gov.ph).',
            'To use any of these rights, email support@mantaho.ph.',
        ],
    },
];

export default function PrivacyPolicyModal({ open, onClose }: PrivacyPolicyModalProps) {
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, onClose]);

    if (!open) return null;

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label="Privacy Policy"
            onClick={onClose}
            style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(43, 29, 18, 0.45)',
                display: 'grid',
                placeItems: 'center',
                padding: '1rem',
                zIndex: 100,
            }}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                style={{
                    width: '100%',
                    maxWidth: 520,
                    maxHeight: '88vh',
                    display: 'flex',
                    flexDirection: 'column',
                    background: '#fff',
                    borderRadius: 20,
                    boxShadow: '0 16px 40px rgba(122, 68, 36, 0.25)',
                    fontFamily: 'sans-serif',
                }}
            >
                <div
                    style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '1.2rem 1.5rem 0.9rem',
                        borderBottom: `1px solid ${COLORS.grid}`,
                    }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                        <span
                            style={{
                                width: 34,
                                height: 34,
                                borderRadius: 10,
                                background: COLORS.noteBg,
                                color: COLORS.noteText,
                                display: 'grid',
                                placeItems: 'center',
                            }}
                        >
                            <ShieldCheck size={18} />
                        </span>
                        <div>
                            <div style={{ fontSize: '1.1rem', fontWeight: 800, color: COLORS.ink }}>Privacy Policy</div>
                            <div style={{ fontSize: '0.74rem', color: COLORS.muted }}>Mantaho · Data Privacy Act of 2012 (RA 10173)</div>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                        style={{ border: 'none', background: 'transparent', color: COLORS.muted, cursor: 'pointer', display: 'grid', placeItems: 'center' }}
                    >
                        <X size={18} />
                    </button>
                </div>

                <div style={{ overflowY: 'auto', padding: '1rem 1.5rem' }}>
                    <p style={{ margin: '0 0 1rem', fontSize: '0.84rem', color: COLORS.ink, lineHeight: 1.55 }}>
                        Mantaho respects your privacy. This explains what personal information we collect when you create an account or
                        place an order, why we need it, and what you can do about it.
                    </p>

                    {SECTIONS.map((section) => (
                        <div key={section.title} style={{ marginBottom: '1rem' }}>
                            <h3 style={{ margin: '0 0 0.35rem', fontSize: '0.9rem', fontWeight: 800, color: COLORS.ink }}>{section.title}</h3>
                            {section.body.length === 1 ? (
                                <p style={{ margin: 0, fontSize: '0.82rem', color: COLORS.ink, lineHeight: 1.55 }}>{section.body[0]}</p>
                            ) : (
                                <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.82rem', color: COLORS.ink, lineHeight: 1.55 }}>
                                    {section.body.map((line) => (
                                        <li key={line} style={{ marginBottom: '0.25rem' }}>
                                            {line}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    ))}
                </div>

                <div style={{ padding: '0.9rem 1.5rem 1.2rem', borderTop: `1px solid ${COLORS.grid}` }}>
                    <button
                        type="button"
                        onClick={onClose}
                        style={{
                            width: '100%',
                            padding: '0.75rem',
                            borderRadius: 10,
                            border: 'none',
                            background: COLORS.accent,
                            color: COLORS.ink,
                            fontWeight: 700,
                            fontSize: '0.9rem',
                            cursor: 'pointer',
                        }}
                    >
                        I understand
                    </button>
                </div>
            </div>
        </div>
    );
}