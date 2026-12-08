import AppLayout from '../../Layouts/AppLayout';
import { Head } from '@inertiajs/react';
import UpdateProfileInformationForm from './Partials/UpdateProfileInformationForm';
import UpdatePasswordForm from './Partials/UpdatePasswordForm';
import DeleteUserForm from './Partials/DeleteUserForm';
import UsersWithAccess from '../../Components/UsersWithAccess';
import type { CSSProperties } from 'react';

interface TeamUser {
    id: number;
    name: string;
    email: string;
    role: 'admin' | 'staff' | 'customer';
}

interface EditProps {
    mustVerifyEmail: boolean;
    status?: string;
    users: TeamUser[];
}

const COLORS = {
    ink: '#2b1d12',
    muted: '#8a7a6c',
};

// Same card surface as Dashboard: 20px radius, soft border, lighter shadow
const cardStyle: CSSProperties = {
    background: '#fff',
    borderRadius: '20px',
    boxShadow: '0 2px 12px rgba(122, 68, 36, 0.07)',
    border: '1px solid rgba(240, 217, 192, 0.6)',
};

export default function Edit({ mustVerifyEmail, status, users }: EditProps) {
    return (
        <AppLayout>
            <Head title="Profile" />

            <style>{`
                .mt-card { transition: transform 0.2s ease, box-shadow 0.2s ease; }
                .mt-card:hover { transform: translateY(-3px); box-shadow: 0 10px 28px rgba(122, 68, 36, 0.16); }
            `}</style>

            {/* Centered column: header and cards share the same width */}
            <div style={{ maxWidth: '640px', margin: '0 auto' }}>
                <div style={{ marginBottom: '1.75rem' }}>
                    <h1 style={{ margin: 0, fontSize: '1.7rem', fontWeight: 800, letterSpacing: '-0.02em', color: COLORS.ink }}>
                        Profile
                    </h1>
                    <div style={{ fontSize: '0.85rem', color: COLORS.muted, marginTop: '0.3rem' }}>
                        Manage your account and who has access
                    </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    <div className="mt-card" style={{ ...cardStyle, padding: '1.4rem 1.6rem' }}>
                        <UpdateProfileInformationForm mustVerifyEmail={mustVerifyEmail} status={status} />
                    </div>

                    {/* Only admins receive the user list, so hide the card when it's empty */}
                    {users.length > 0 && (
                        <div className="mt-card" style={{ ...cardStyle, padding: '1.4rem 1.6rem' }}>
                            <UsersWithAccess users={users} />
                        </div>
                    )}

                    <div className="mt-card" style={{ ...cardStyle, padding: '1.4rem 1.6rem' }}>
                        <UpdatePasswordForm />
                    </div>

                    <div className="mt-card" style={{ ...cardStyle, padding: '1.4rem 1.6rem' }}>
                        <DeleteUserForm />
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}