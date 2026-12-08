import { useForm } from '@inertiajs/react';
import { FormEvent, useRef, useState } from 'react';
import type { CSSProperties } from 'react';

const COLORS = {
    ink: '#2b1d12',
    muted: '#8a7a6c',
    brown: '#7a4424',
    grid: '#f0e2cc',
    red: '#c0392b',
};

// Same card surface as Dashboard
const cardStyle: CSSProperties = {
    background: '#fff',
    borderRadius: '20px',
    boxShadow: '0 20px 48px rgba(43, 29, 18, 0.22)',
};

export default function DeleteUserForm() {
    const [confirmingDeletion, setConfirmingDeletion] = useState(false);
    const passwordInput = useRef<HTMLInputElement>(null);

    const { data, setData, delete: destroy, processing, reset, errors, clearErrors } = useForm({
        password: '',
    });

    function confirmUserDeletion() {
        setConfirmingDeletion(true);
    }

    function closeModal() {
        setConfirmingDeletion(false);
        clearErrors();
        reset();
    }

    function deleteUser(e: FormEvent) {
        e.preventDefault();

        destroy(route('profile.destroy'), {
            preserveScroll: true,
            onSuccess: () => closeModal(),
            onError: () => passwordInput.current?.focus(),
            onFinish: () => reset(),
        });
    }

    return (
        <section>
            <style>{`
                .mt-delete-trigger { transition: background 0.2s ease, transform 0.2s ease; }
                .mt-delete-trigger:hover { background: #fbe0dc; transform: translateY(-2px); }
                .mt-cancel:hover { background: #f0d9c0; }
                .mt-confirm-delete:hover:not(:disabled) { background: #a5301f; }
            `}</style>

            <header>
                <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: COLORS.ink }}>Delete Account</h2>
                <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: COLORS.muted }}>
                    Once your account is deleted, all of its resources and data will be permanently deleted.
                    Before deleting your account, please download any data or information that you wish to retain.
                </p>
            </header>

            <button
                onClick={confirmUserDeletion}
                className="mt-delete-trigger"
                style={{
                    marginTop: '1.1rem',
                    padding: '0.65rem 1.25rem',
                    background: '#fdf1ef',
                    border: '1px solid #f3d9d4',
                    borderRadius: '10px',
                    fontWeight: 700,
                    color: COLORS.red,
                    cursor: 'pointer',
                }}
            >
                Delete Account
            </button>

            {confirmingDeletion && (
                <div
                    style={{
                        position: 'fixed',
                        inset: 0,
                        background: 'rgba(43, 29, 18, 0.45)',
                        display: 'grid',
                        placeItems: 'center',
                        zIndex: 50,
                    }}
                    onClick={closeModal}
                >
                    <div style={{ ...cardStyle, padding: '1.5rem', width: '380px' }} onClick={(e) => e.stopPropagation()}>
                        <h3 style={{ marginTop: 0, color: COLORS.ink, fontSize: '1.1rem', fontWeight: 700 }}>
                            Are you sure you want to delete your account?
                        </h3>
                        <p style={{ fontSize: '0.8rem', color: COLORS.muted, marginBottom: '1rem' }}>
                            Once your account is deleted, all of its resources and data will be permanently
                            deleted. Please enter your password to confirm you would like to permanently delete
                            your account.
                        </p>

                        <form onSubmit={deleteUser}>
                            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: COLORS.ink, marginBottom: '0.35rem' }}>
                                Password
                            </label>
                            <input
                                ref={passwordInput}
                                type="password"
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                style={{
                                    width: '100%',
                                    padding: '0.6rem 0.75rem',
                                    borderRadius: '8px',
                                    border: `1px solid ${COLORS.grid}`,
                                    background: '#fdf3e2',
                                    fontSize: '0.88rem',
                                    marginBottom: '0.25rem',
                                    boxSizing: 'border-box',
                                }}
                            />
                            {errors.password && <p style={{ color: COLORS.red, fontSize: '0.75rem', margin: '0 0 0.75rem' }}>{errors.password}</p>}

                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1rem' }}>
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="mt-cancel"
                                    style={{
                                        padding: '0.6rem 1.1rem',
                                        background: '#f7e6d3',
                                        border: 'none',
                                        borderRadius: '10px',
                                        color: COLORS.brown,
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                        transition: 'background 0.2s ease',
                                    }}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="mt-confirm-delete"
                                    style={{
                                        padding: '0.6rem 1.1rem',
                                        background: COLORS.red,
                                        border: 'none',
                                        borderRadius: '10px',
                                        color: '#fff',
                                        fontWeight: 700,
                                        cursor: processing ? 'not-allowed' : 'pointer',
                                        opacity: processing ? 0.7 : 1,
                                        transition: 'background 0.2s ease',
                                    }}
                                >
                                    Delete Account
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </section>
    );
}