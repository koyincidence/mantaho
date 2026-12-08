import { useState, FormEventHandler } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { Mail, Lock, Eye, EyeOff, ShieldCheck, ShoppingBag, Store } from 'lucide-react';
import PrivacyPolicyModal from '../../Components/PrivacyPolicyModal';

type LoginMode = 'customer' | 'shop';

interface LoginProps {
    status?: string;
    canResetPassword: boolean;
}

const COLORS = {
    brown: '#a86a10',
    ink: '#2b1d12',
    muted: '#8a7a6c',
    accent: '#e8a33d',
    accentDark: '#d9901f',
    noteBg: '#e3f5e9',
    noteText: '#1f7a45',
};

export default function Login({ status, canResetPassword }: LoginProps) {
    const [showPassword, setShowPassword] = useState(false);
    const [showPolicy, setShowPolicy] = useState(false);
    // ?as=shop opens the shop tab directly (handy for the owner's bookmark)
    const [mode, setMode] = useState<LoginMode>(() =>
        typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('as') === 'shop' ? 'shop' : 'customer',
    );

    const { data, setData, post, processing, errors, reset, clearErrors, transform } = useForm({
        email: '',
        password: '',
        remember: false as boolean,
    });

    // Tell the server which door was used, so it can refuse the wrong kind of account
    transform((d) => ({ ...d, login_as: mode }));

    function switchMode(next: LoginMode) {
        setMode(next);
        clearErrors();
    }

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('login'), {
            onFinish: () => reset('password'),
        });
    };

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
            <Head title="Log in" />

            {/* Logo */}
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
            {/* Card */}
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
                <h1 style={{ margin: 0, fontSize: '1.4rem', color: COLORS.ink, textAlign: 'center' }}>
                    Welcome back
                </h1>
                <p style={{ margin: '0.4rem 0 1.1rem', fontSize: '0.85rem', color: COLORS.muted, textAlign: 'center' }}>
                    {mode === 'shop'
                        ? 'Log in to manage orders, inventory, and your daily kita.'
                        : 'Log in to order taho and track your orders.'}
                </p>

                {/* Who is logging in */}
                <div
                    role="tablist"
                    aria-label="Account type"
                    style={{ display: 'flex', background: '#fdf3e2', borderRadius: '10px', padding: '0.25rem', marginBottom: '1.25rem' }}
                >
                    {([
                        { key: 'customer', label: 'Customer', Icon: ShoppingBag },
                        { key: 'shop', label: 'Shop (owner / staff)', Icon: Store },
                    ] as const).map(({ key, label, Icon }) => (
                        <button
                            key={key}
                            type="button"
                            role="tab"
                            aria-selected={mode === key}
                            onClick={() => switchMode(key)}
                            style={{
                                flex: 1,
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '0.35rem',
                                padding: '0.5rem 0.4rem',
                                borderRadius: '8px',
                                border: 'none',
                                fontSize: '0.8rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                background: mode === key ? '#fff' : 'transparent',
                                color: mode === key ? COLORS.ink : COLORS.muted,
                                boxShadow: mode === key ? '0 1px 4px rgba(122, 68, 36, 0.18)' : 'none',
                            }}
                        >
                            <Icon size={14} />
                            {label}
                        </button>
                    ))}
                </div>

                {status && (
                    <div style={{ marginBottom: '1rem', fontSize: '0.85rem', color: COLORS.noteText }}>
                        {status}
                    </div>
                )}

                <form onSubmit={submit}>
                    {/* Email */}
                    <div style={{ marginBottom: '1.1rem' }}>
                        <label
                            htmlFor="email"
                            style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: COLORS.ink, marginBottom: '0.4rem' }}
                        >
                            Email address
                        </label>
                        <div style={{ position: 'relative' }}>
                            <Mail
                                size={16}
                                color={COLORS.muted}
                                style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }}
                            />
                            <input
                                id="email"
                                type="email"
                                name="email"
                                value={data.email}
                                autoComplete="username"
                                autoFocus
                                placeholder="vendor@mantaho.ph"
                                onChange={(e) => setData('email', e.target.value)}
                                style={{
                                    width: '100%',
                                    padding: '0.7rem 0.9rem 0.7rem 2.5rem',
                                    borderRadius: '10px',
                                    border: '1px solid #ecdfc9',
                                    fontSize: '0.9rem',
                                    outline: 'none',
                                    boxSizing: 'border-box',
                                }}
                            />
                        </div>
                        {errors.email && (
                            <div style={{ marginTop: '0.35rem', fontSize: '0.78rem', color: '#c0392b' }}>{errors.email}</div>
                        )}
                    </div>

                    {/* Password */}
                    <div style={{ marginBottom: '0.9rem' }}>
                        <label
                            htmlFor="password"
                            style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: COLORS.ink, marginBottom: '0.4rem' }}
                        >
                            Password
                        </label>
                        <div style={{ position: 'relative' }}>
                            <Lock
                                size={16}
                                color={COLORS.muted}
                                style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }}
                            />
                            <input
                                id="password"
                                type={showPassword ? 'text' : 'password'}
                                name="password"
                                value={data.password}
                                autoComplete="current-password"
                                placeholder="••••••••"
                                onChange={(e) => setData('password', e.target.value)}
                                style={{
                                    width: '100%',
                                    padding: '0.7rem 2.5rem 0.7rem 2.5rem',
                                    borderRadius: '10px',
                                    border: '1px solid #ecdfc9',
                                    fontSize: '0.9rem',
                                    outline: 'none',
                                    boxSizing: 'border-box',
                                }}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((v) => !v)}
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                style={{
                                    position: 'absolute',
                                    right: '0.75rem',
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    background: 'none',
                                    border: 'none',
                                    cursor: 'pointer',
                                    color: COLORS.muted,
                                    display: 'flex',
                                }}
                            >
                                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                        </div>
                        {errors.password && (
                            <div style={{ marginTop: '0.35rem', fontSize: '0.78rem', color: '#c0392b' }}>{errors.password}</div>
                        )}
                    </div>

                    {/* Remember + forgot */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem', color: COLORS.ink }}>
                            <input
                                type="checkbox"
                                name="remember"
                                checked={data.remember}
                                onChange={(e) => setData('remember', e.target.checked)}
                            />
                            Remember me
                        </label>

                        {canResetPassword && (
                            <Link
                                href={route('password.request')}
                                style={{ fontSize: '0.82rem', color: COLORS.accentDark, fontWeight: 600, textDecoration: 'none' }}
                            >
                                Forgot password?
                            </Link>
                        )}
                    </div>

                    {/* Submit */}
                    <button
                        type="submit"
                        disabled={processing}
                        style={{
                            width: '100%',
                            padding: '0.8rem',
                            borderRadius: '10px',
                            border: 'none',
                            background: COLORS.accent,
                            color: COLORS.ink,
                            fontWeight: 700,
                            fontSize: '0.95rem',
                            cursor: processing ? 'not-allowed' : 'pointer',
                            opacity: processing ? 0.7 : 1,
                        }}
                    >
                     Log In
                    </button>
                </form>

                <div style={{ marginTop: '1rem', textAlign: 'center', fontSize: '0.82rem', color: COLORS.muted }}>
                    {mode === 'customer' ? (
                        <>
                            Don&apos;t have an account?{' '}
                            <Link href={route('register')} style={{ color: COLORS.accentDark, fontWeight: 600, textDecoration: 'none' }}>
                                Register
                            </Link>
                        </>
                    ) : (
                        'Shop accounts are created by the owner.'
                    )}
                </div>

                {/* Privacy note */}
                <div
                    style={{
                        marginTop: '1.1rem',
                        display: 'flex',
                        gap: '0.6rem',
                        alignItems: 'flex-start',
                        background: COLORS.noteBg,
                        borderRadius: '10px',
                        padding: '0.7rem 0.85rem',
                    }}
                >
                    <ShieldCheck size={16} color={COLORS.noteText} style={{ marginTop: '0.1rem', flexShrink: 0 }} />
                    <span style={{ fontSize: '0.75rem', color: COLORS.noteText, lineHeight: 1.4 }}>
                        {mode === 'shop'
                            ? 'Private vendor access only. Sales figures and financial data are protected and visible after authentication.'
                            : 'We only use your details to process your orders. By logging in you agree to our '}
                        {mode === 'customer' && (
                            <>
                                <button
                                    type="button"
                                    onClick={() => setShowPolicy(true)}
                                    style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', font: 'inherit', color: COLORS.noteText, fontWeight: 700, textDecoration: 'underline' }}
                                >
                                    Privacy Policy
                                </button>
                                .
                            </>
                        )}
                    </span>
                </div>
            </div>

            <PrivacyPolicyModal open={showPolicy} onClose={() => setShowPolicy(false)} />

            <div style={{ marginTop: '1.25rem', fontSize: '0.8rem', color: COLORS.muted }}>
                Need help?{' '}
                <a href="mailto:support@mantaho.ph" style={{ color: COLORS.accentDark, textDecoration: 'underline' }}>
                    Contact Mantaho support
                </a>
            </div>
        </div>
    );
}