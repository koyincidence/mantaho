import { useState, FormEventHandler } from 'react';
import { Head, useForm } from '@inertiajs/react';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';
import AuthShell from '../../Components/AuthShell';

interface ResetPasswordProps {
    token: string;
    email: string;
}

const COLORS = {
    ink: '#2b1d12',
    muted: '#8a7a6c',
    accent: '#e8a33d',
};

const inputStyle = {
    width: '100%',
    padding: '0.7rem 2.5rem 0.7rem 2.5rem',
    borderRadius: '10px',
    border: '1px solid #ecdfc9',
    fontSize: '0.9rem',
    outline: 'none',
    boxSizing: 'border-box' as const,
};

const labelStyle = { display: 'block', fontSize: '0.85rem', fontWeight: 600, color: COLORS.ink, marginBottom: '0.4rem' };
const errorStyle = { marginTop: '0.35rem', fontSize: '0.78rem', color: '#c0392b' };
const iconLeft = { position: 'absolute' as const, left: '0.85rem', top: '50%', transform: 'translateY(-50%)' };
const eyeBtn = {
    position: 'absolute' as const,
    right: '0.75rem',
    top: '50%',
    transform: 'translateY(-50%)',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    color: COLORS.muted,
    display: 'flex',
};

export default function ResetPassword({ token, email }: ResetPasswordProps) {
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    const { data, setData, post, processing, errors, reset } = useForm({
        token,
        email,
        password: '',
        password_confirmation: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('password.store'), {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <AuthShell title="Choose a new password" subtitle="Use at least 8 characters. You will be able to log in right after.">
            <Head title="Reset password" />

            <form onSubmit={submit}>
                <div style={{ marginBottom: '1.1rem' }}>
                    <label htmlFor="email" style={labelStyle}>Email address</label>
                    <div style={{ position: 'relative' }}>
                        <Mail size={16} color={COLORS.muted} style={iconLeft} />
                        <input id="email" type="email" name="email" value={data.email} readOnly autoComplete="username" style={{ ...inputStyle, background: '#fdf8ef' }} />
                    </div>
                    {errors.email && <div style={errorStyle}>{errors.email}</div>}
                </div>

                <div style={{ marginBottom: '1.1rem' }}>
                    <label htmlFor="password" style={labelStyle}>New password</label>
                    <div style={{ position: 'relative' }}>
                        <Lock size={16} color={COLORS.muted} style={iconLeft} />
                        <input
                            id="password"
                            type={showPassword ? 'text' : 'password'}
                            name="password"
                            value={data.password}
                            autoComplete="new-password"
                            autoFocus
                            placeholder="••••••••"
                            onChange={(e) => setData('password', e.target.value)}
                            style={inputStyle}
                        />
                        <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'} style={eyeBtn}>
                            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                    </div>
                    {errors.password && <div style={errorStyle}>{errors.password}</div>}
                </div>

                <div style={{ marginBottom: '1.25rem' }}>
                    <label htmlFor="password_confirmation" style={labelStyle}>Confirm new password</label>
                    <div style={{ position: 'relative' }}>
                        <Lock size={16} color={COLORS.muted} style={iconLeft} />
                        <input
                            id="password_confirmation"
                            type={showConfirm ? 'text' : 'password'}
                            name="password_confirmation"
                            value={data.password_confirmation}
                            autoComplete="new-password"
                            placeholder="••••••••"
                            onChange={(e) => setData('password_confirmation', e.target.value)}
                            style={inputStyle}
                        />
                        <button type="button" onClick={() => setShowConfirm((v) => !v)} aria-label={showConfirm ? 'Hide password' : 'Show password'} style={eyeBtn}>
                            {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                    </div>
                    {errors.password_confirmation && <div style={errorStyle}>{errors.password_confirmation}</div>}
                </div>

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
                    {processing ? 'Saving…' : 'Reset password'}
                </button>
            </form>
        </AuthShell>
    );
}