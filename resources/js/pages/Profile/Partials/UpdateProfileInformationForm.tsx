import { Transition } from '@headlessui/react';
import { useForm, usePage, Link } from '@inertiajs/react';
import { FormEvent } from 'react';
import type { CSSProperties } from 'react';

const COLORS = {
    brown: '#7a4424',
    ink: '#2b1d12',
    muted: '#8a7a6c',
    line: '#f0a030',
    lineEnd: '#d9822b',
    grid: '#f0e2cc',
    red: '#c0392b',
    green: '#1f7a45',
};

interface PageProps {
    [key: string]: unknown;
    auth: {
        user: {
            name: string;
            email: string;
            email_verified_at: string | null;
        };
    };
}

interface UpdateProfileInformationProps {
    mustVerifyEmail: boolean;
    status?: string;
}

const labelStyle: CSSProperties = {
    display: 'block',
    fontSize: '0.82rem',
    fontWeight: 700,
    color: COLORS.ink,
    marginBottom: '0.35rem',
};

export default function UpdateProfileInformationForm({ mustVerifyEmail, status }: UpdateProfileInformationProps) {
    const user = usePage<PageProps>().props.auth.user;

    const { data, setData, patch, errors, processing, recentlySuccessful } = useForm({
        name: user.name,
        email: user.email,
    });

    function submit(e: FormEvent) {
        e.preventDefault();
        patch(route('profile.update'));
    }

    const inputStyle = {
        width: '100%',
        padding: '0.6rem 0.75rem',
        borderRadius: '8px',
        border: `1px solid ${COLORS.grid}`,
        background: '#fdf3e2',
        fontSize: '0.88rem',
        marginBottom: '0.25rem',
        boxSizing: 'border-box' as const,
    };

    return (
        <section>
            <style>{`
                .mt-save { transition: transform 0.2s ease, box-shadow 0.2s ease; }
                .mt-save:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 8px 20px rgba(122, 68, 36, 0.22); }
                .mt-link:hover { color: #4f2a14; }
            `}</style>

            <header>
                <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: COLORS.ink }}>Profile Information</h2>
                <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: COLORS.muted }}>
                    Update your account's profile information and email address.
                </p>
            </header>

            <form onSubmit={submit} style={{ marginTop: '1.1rem' }}>
                <label style={labelStyle}>Name</label>
                <input
                    type="text"
                    value={data.name}
                    onChange={(e) => setData('name', e.target.value)}
                    required
                    autoComplete="name"
                    style={inputStyle}
                />
                {errors.name && <p style={{ color: COLORS.red, fontSize: '0.75rem', margin: '0 0 0.75rem' }}>{errors.name}</p>}

                <label style={{ ...labelStyle, marginTop: '0.75rem' }}>Email</label>
                <input
                    type="email"
                    value={data.email}
                    onChange={(e) => setData('email', e.target.value)}
                    required
                    autoComplete="username"
                    style={inputStyle}
                />
                {errors.email && <p style={{ color: COLORS.red, fontSize: '0.75rem', margin: '0 0 0.75rem' }}>{errors.email}</p>}

                {mustVerifyEmail && user.email_verified_at === null && (
                    <div style={{ margin: '0.75rem 0', fontSize: '0.8rem', color: COLORS.ink }}>
                        Your email address is unverified.{' '}
                        <Link
                            href={route('verification.send')}
                            method="post"
                            as="button"
                            className="mt-link"
                            style={{
                                color: COLORS.brown,
                                textDecoration: 'underline',
                                background: 'none',
                                border: 'none',
                                cursor: 'pointer',
                                fontSize: '0.8rem',
                                fontWeight: 700,
                                transition: 'color 0.2s ease',
                            }}
                        >
                            Click here to re-send the verification email.
                        </Link>
                        {status === 'verification-link-sent' && (
                            <div style={{ marginTop: '0.5rem', fontSize: '0.8rem', fontWeight: 700, color: COLORS.green }}>
                                A new verification link has been sent to your email address.
                            </div>
                        )}
                    </div>
                )}

                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '1rem' }}>
                    <button
                        type="submit"
                        disabled={processing}
                        className="mt-save"
                        style={{
                            padding: '0.65rem 1.25rem',
                            background: `linear-gradient(135deg, ${COLORS.line}, ${COLORS.lineEnd})`,
                            border: 'none',
                            borderRadius: '10px',
                            fontWeight: 700,
                            color: '#fff',
                            fontSize: '0.88rem',
                            cursor: processing ? 'not-allowed' : 'pointer',
                            opacity: processing ? 0.7 : 1,
                        }}
                    >
                        Save
                    </button>

                    <Transition
                        show={recentlySuccessful}
                        enter="transition ease-in-out"
                        enterFrom="opacity-0"
                        leave="transition ease-in-out"
                        leaveTo="opacity-0"
                    >
                        <p style={{ fontSize: '0.82rem', fontWeight: 700, color: COLORS.muted }}>Saved.</p>
                    </Transition>
                </div>
            </form>
        </section>
    );
}