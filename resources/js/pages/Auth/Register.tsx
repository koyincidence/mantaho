import { useState, FormEventHandler } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { User, Mail, Lock, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import PrivacyPolicyModal from '../../Components/PrivacyPolicyModal';

const COLORS = {
    brown: '#a86a10',
    ink: '#2b1d12',
    muted: '#8a7a6c',
    accent: '#e8a33d',
    accentDark: '#d9901f',
    noteBg: '#e3f5e9',
    noteText: '#1f7a45',
};

export default function Register() {
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [showPolicy, setShowPolicy] = useState(false);

    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
        privacy_consent: false as boolean,
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        if (!data.privacy_consent) return;
        post(route('register'), {
            onFinish: () => reset('password', 'password_confirmation'),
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
            <Head title="Register" />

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
                <img
                    src="/images/mantaho-logo.png"
                    alt="Mantaho"
                    style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }}
                />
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
                    Create a customer account
                </h1>
                <p style={{ margin: '0.4rem 0 1.5rem', fontSize: '0.85rem', color: COLORS.muted, textAlign: 'center' }}>
                    Sign up to order taho online and track your orders.
                </p>

                <form onSubmit={submit}>
                    {/* Name */}
                    <div style={{ marginBottom: '1.1rem' }}>
                        <label
                            htmlFor="name"
                            style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: COLORS.ink, marginBottom: '0.4rem' }}
                        >
                            Full name
                        </label>
                        <div style={{ position: 'relative' }}>
                            <User
                                size={16}
                                color={COLORS.muted}
                                style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }}
                            />
                            <input
                                id="name"
                                type="text"
                                name="name"
                                value={data.name}
                                autoComplete="name"
                                autoFocus
                                placeholder="Juan Dela Cruz"
                                onChange={(e) => setData('name', e.target.value)}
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
                        {errors.name && (
                            <div style={{ marginTop: '0.35rem', fontSize: '0.78rem', color: '#c0392b' }}>{errors.name}</div>
                        )}
                    </div>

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
                    <div style={{ marginBottom: '1.1rem' }}>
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
                                autoComplete="new-password"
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

                    {/* Confirm password */}
                    <div style={{ marginBottom: '1.25rem' }}>
                        <label
                            htmlFor="password_confirmation"
                            style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: COLORS.ink, marginBottom: '0.4rem' }}
                        >
                            Confirm password
                        </label>
                        <div style={{ position: 'relative' }}>
                            <Lock
                                size={16}
                                color={COLORS.muted}
                                style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }}
                            />
                            <input
                                id="password_confirmation"
                                type={showConfirm ? 'text' : 'password'}
                                name="password_confirmation"
                                value={data.password_confirmation}
                                autoComplete="new-password"
                                placeholder="••••••••"
                                onChange={(e) => setData('password_confirmation', e.target.value)}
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
                                onClick={() => setShowConfirm((v) => !v)}
                                aria-label={showConfirm ? 'Hide password' : 'Show password'}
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
                                {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                        </div>
                        {errors.password_confirmation && (
                            <div style={{ marginTop: '0.35rem', fontSize: '0.78rem', color: '#c0392b' }}>
                                {errors.password_confirmation}
                            </div>
                        )}
                    </div>

                    {/* Data privacy consent (required) */}
                    <div style={{ marginBottom: '1.25rem' }}>
                        <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.55rem', fontSize: '0.8rem', color: COLORS.ink, lineHeight: 1.45, cursor: 'pointer' }}>
                            <input
                                type="checkbox"
                                name="privacy_consent"
                                checked={data.privacy_consent}
                                onChange={(e) => setData('privacy_consent', e.target.checked)}
                                style={{ marginTop: '0.2rem' }}
                            />
                            <span>
                                I have read and agree to the{' '}
                                <button
                                    type="button"
                                    onClick={() => setShowPolicy(true)}
                                    style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', font: 'inherit', color: COLORS.accentDark, fontWeight: 700, textDecoration: 'underline' }}
                                >
                                    Privacy Policy
                                </button>
                                , and I consent to Mantaho collecting and using my personal information to process my orders.
                            </span>
                        </label>
                        {errors.privacy_consent && (
                            <div style={{ marginTop: '0.35rem', fontSize: '0.78rem', color: '#c0392b' }}>{errors.privacy_consent}</div>
                        )}
                    </div>

                    {/* Submit */}
                    <button
                        type="submit"
                        disabled={processing || !data.privacy_consent}
                        style={{
                            width: '100%',
                            padding: '0.8rem',
                            borderRadius: '10px',
                            border: 'none',
                            background: COLORS.accent,
                            color: COLORS.ink,
                            fontWeight: 700,
                            fontSize: '0.95rem',
                            cursor: processing || !data.privacy_consent ? 'not-allowed' : 'pointer',
                            opacity: processing || !data.privacy_consent ? 0.6 : 1,
                        }}
                    >
                        Create account
                    </button>
                </form>

                <div style={{ marginTop: '1rem', textAlign: 'center', fontSize: '0.82rem', color: COLORS.muted }}>
                    Already have an account?{' '}
                    <Link href={route('login')} style={{ color: COLORS.accentDark, fontWeight: 600, textDecoration: 'none' }}>
                        Log in
                    </Link>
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
                        Your details are used only to process your orders. Passwords are stored encrypted and are never shown to anyone.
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