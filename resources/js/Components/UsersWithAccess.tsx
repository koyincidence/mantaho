import { usePage } from '@inertiajs/react';

type Role = 'admin' | 'staff' | 'customer';

interface TeamUser {
    id: number;
    name: string;
    email: string;
    role: Role;
}

const COLORS = {
    brown: '#7a4424',
    ink: '#2b1d12',
    muted: '#8a7a6c',
};

const ROLE_BADGE: Record<Role, { label: string; bg: string; color: string }> = {
    admin: { label: 'Vendor admin', bg: '#fbe9c9', color: '#a86a10' },
    staff: { label: 'Staff', bg: '#dcf1e2', color: '#1f7a45' },
    customer: { label: 'Customer', bg: '#f0e4d0', color: COLORS.brown },
};

const AVATAR_COLORS = ['#f2d9b0', '#d9e8d0', '#e0d3f0', '#f0cfd6', '#cfe3f0'];
function avatarColor(name: string): string {
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function initials(name: string): string {
    return name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
}

interface UsersWithAccessProps {
    users: TeamUser[];
    className?: string;
}

// Only admins and staff manage the dashboard — customers have their own
// separate account but no backend access, so they're left off this list.
export default function UsersWithAccess({ users, className = '' }: UsersWithAccessProps) {
    const { auth } = usePage<{ auth?: { user?: { id?: number } } }>().props;
    const teamUsers = users.filter((u) => u.role === 'admin' || u.role === 'staff');

    return (
        <section className={className}>
            <header>
                <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: COLORS.ink }}>
                    Who has access
                </h2>
                <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', color: COLORS.muted }}>
                    Admins and staff accounts that can sign in to this dashboard.
                </p>
            </header>

            <div style={{ marginTop: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                {teamUsers.length === 0 ? (
                    <p style={{ fontSize: '0.85rem', color: COLORS.muted }}>No other accounts yet.</p>
                ) : (
                    teamUsers.map((u) => {
                        const badge = ROLE_BADGE[u.role];
                        const isYou = u.id === auth?.user?.id;
                        return (
                            <div
                                key={u.id}
                                style={{
                                    display: 'flex', alignItems: 'center', gap: '0.75rem',
                                    padding: '0.65rem 0.85rem', borderRadius: '10px',
                                    border: '1px solid #f0e4d0',
                                }}
                            >
                                <span
                                    style={{
                                        width: 36, height: 36, borderRadius: '50%',
                                        background: avatarColor(u.name), display: 'grid',
                                        placeItems: 'center', fontSize: '0.75rem', fontWeight: 700,
                                        color: COLORS.ink, flexShrink: 0,
                                    }}
                                >
                                    {initials(u.name)}
                                </span>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ fontSize: '0.88rem', fontWeight: 600, color: COLORS.ink }}>
                                        {u.name} {isYou && <span style={{ color: COLORS.muted, fontWeight: 400 }}>(you)</span>}
                                    </div>
                                    <div style={{ fontSize: '0.78rem', color: COLORS.muted }}>{u.email}</div>
                                </div>
                                <span
                                    style={{
                                        fontSize: '0.72rem', fontWeight: 700, padding: '0.25rem 0.65rem',
                                        borderRadius: '999px', background: badge.bg, color: badge.color,
                                        flexShrink: 0,
                                    }}
                                >
                                    {badge.label}
                                </span>
                            </div>
                        );
                    })
                )}
            </div>
        </section>
    );
}