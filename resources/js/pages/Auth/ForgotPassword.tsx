import { FormEventHandler } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { Mail, ArrowLeft } from 'lucide-react';
import AuthShell from '../../Components/AuthShell';

const COLORS = {
    ink: '#2b1d12',
    muted: '#8a7a6c',
    accent: '#e8a33d',
    accentDark: '#d9901f',
    noteBg: '#e3f5e9',
    noteText: '#1f7a45',
};

export default function ForgotPassword({ status }: { status?: string }) {
    const { data, setData, post, processing, errors } = useForm({ email: '' });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('password.email'));
    };

    return (
        <AuthShell
            title="Forgot your password?"
            subtitle="Enter the email you signed up with and we will send you a link to choose a new password."
        >
            <Head title="Forgot password" />

            {status && (
                <div
                    role="status"
                    style={{
                        marginBottom: '1rem',
                        background: COLORS.noteBg,
                        color: COLORS.noteText,
                        borderRadius: '10px',
                        padding: '0.7rem 0.85rem',
                        fontSize: '0.82rem',
                        fontWeight: 600,
                        lineHeight: 1.4,
                    }}
                >
                    {status}
                </div>
            )}

            <form onSubmit={submit}>
                <div style={{ marginBottom: '1.25rem' }}>
                    <label htmlFor="email" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: COLORS.ink, marginBottom: '0.4rem' }}>
                        Email address
                    </label>
                    <div style={{ position: 'relative' }}>
                        <Mail size={16} color={COLORS.muted} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                        <input
                            id="email"
                            type="email"
                            name="email"
                            value={data.email}
                            autoComplete="username"
                            autoFocus
                            placeholder="you@example.com"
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
                    {errors.email && <div style={{ marginTop: '0.35rem', fontSize: '0.78rem', color: '#c0392b' }}>{errors.email}</div>}
                </div>

                <button
                    type="submit"
                    disabled={processing || data.email.trim() === ''}
                    style={{
                        width: '100%',
                        padding: '0.8rem',
                        borderRadius: '10px',
                        border: 'none',
                        background: COLORS.accent,
                        color: COLORS.ink,
                        fontWeight: 700,
                        fontSize: '0.95rem',
                        cursor: processing || data.email.trim() === '' ? 'not-allowed' : 'pointer',
                        opacity: processing || data.email.trim() === '' ? 0.6 : 1,
                    }}
                >
                    {processing ? 'Sending…' : 'Email me a reset link'}
                </button>
            </form>

            <div style={{ marginTop: '1rem', textAlign: 'center', fontSize: '0.82rem' }}>
                <Link
                    href={route('login')}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', color: COLORS.accentDark, fontWeight: 600, textDecoration: 'none' }}
                >
                    <ArrowLeft size={14} />
                    Back to log in
                </Link>
            </div>
        </AuthShell>
    );
}