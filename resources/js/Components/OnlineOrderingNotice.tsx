import { Ban } from 'lucide-react';
import { COLORS } from '../lib/storefront';

export default function OnlineOrderingNotice() {
  return (
    <div
      role="alert"
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: '0.7rem',
        background: '#fdf1ef',
        border: '1px solid #f3d9d4',
        color: COLORS.red,
        borderRadius: 14,
        padding: '0.9rem 1.1rem',
        marginBottom: '1.2rem',
      }}
    >
      <Ban size={18} style={{ flexShrink: 0, marginTop: 1 }} />
      <div>
        <div style={{ fontWeight: 800, fontSize: '0.92rem' }}>Online ordering is currently unavailable</div>
        <div style={{ fontSize: '0.8rem', marginTop: 2 }}>
          We are not accepting online orders right now. Please check back later or visit the shop.
        </div>
      </div>
    </div>
  );
}