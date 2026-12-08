import { useForm } from '@inertiajs/react';
import { FormEvent, useRef } from 'react';
import { Transition } from '@headlessui/react';
import type { CSSProperties } from 'react';

const COLORS = {
    ink: '#2b1d12',
    muted: '#8a7a6c',
    line: '#f0a030',
    lineEnd: '#d9822b',
    grid: '#f0e2cc',
    red: '#c0392b',
};

const labelStyle: CSSProperties = {
    display: 'block',
    fontSize: '0.82rem',
    fontWeight: 700,
    color: COLORS.ink,
    marginBottom: '0.35rem',
};

export default function UpdatePasswordForm() {
    const passwordInput = useRef<HTMLInputElement>(null);
    const currentPasswordInput = useRef<HTMLInputElement>(null);

    const { data, setData, errors, put, reset, processing, recentlySuccessful } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    function updatePassword(e: FormEvent) {
        e.preventDefault();

        put(route('password.update'), {
            preserveScroll: true,
            onSuccess: () => reset(),
            onError: (errs: Record<string, string>) => {
                if (errs.password) {
                    reset('password', 'password_confirmation');
                    passwordInput.current?.focus();
                }
                if (errs.current_password) {
                    reset('current_password');
                    currentPasswordInput.current?.focus();
                }
            },
        });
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
            `}</style>

            <header>
                <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: COLORS.ink }}>Update Password</h2>
                <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: COLORS.muted }}>
                    Ensure your account is using a long, random password to stay secure.
                </p>
            </header>

            <form onSubmit={updatePassword} style={{ marginTop: '1.1rem' }}>
                <label style={labelStyle}>Current Password</label>
                <input
                    ref={currentPasswordInput}
                    type="password"
                    value={data.current_password}
                    onChange={(e) => setData('current_password', e.target.value)}
                    autoComplete="current-password"
                    style={inputStyle}
                />
                {errors.current_password && <p style={{ color: COLORS.red, fontSize: '0.75rem', margin: '0 0 0.75rem' }}>{errors.current_password}</p>}

                <label style={{ ...labelStyle, marginTop: '0.75rem' }}>New Password</label>
                <input
                    ref={passwordInput}
                    type="password"
                    value={data.password}
                    onChange={(e) => setData('password', e.target.value)}
                    autoComplete="new-password"
                    style={inputStyle}
                />
                {errors.password && <p style={{ color: COLORS.red, fontSize: '0.75rem', margin: '0 0 0.75rem' }}>{errors.password}</p>}

                <label style={{ ...labelStyle, marginTop: '0.75rem' }}>Confirm Password</label>
                <input
                    type="password"
                    value={data.password_confirmation}
                    onChange={(e) => setData('password_confirmation', e.target.value)}
                    autoComplete="new-password"
                    style={inputStyle}
                />
                {errors.password_confirmation && <p style={{ color: COLORS.red, fontSize: '0.75rem', margin: '0 0 0.75rem' }}>{errors.password_confirmation}</p>}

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