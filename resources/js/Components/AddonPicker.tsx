import { Minus, Plus } from 'lucide-react';
import type { CSSProperties } from 'react';
import { COLORS, formatCurrency } from '../lib/storefront';

export interface Addon {
  id: number;
  name: string;
  price: number | string;
}

interface AddonPickerProps {
  addons: Addon[];
  quantities: Record<number, number>;
  onChange: (id: number, quantity: number) => void;
  disabled?: boolean;
}

const stepBtn: CSSProperties = {
  width: 26,
  height: 26,
  border: 'none',
  background: 'transparent',
  color: COLORS.brown,
  display: 'grid',
  placeItems: 'center',
  cursor: 'pointer',
};

export default function AddonPicker({ addons, quantities, onChange, disabled = false }: AddonPickerProps) {
  if (addons.length === 0) return null;

  return (
    <div style={{ borderTop: `1px dashed ${COLORS.line}`, marginTop: '1rem', paddingTop: '0.9rem' }}>
      <div style={{ fontSize: '0.74rem', fontWeight: 700, color: COLORS.muted, marginBottom: '0.5rem' }}>
        Add-ons (optional)
      </div>
      <div style={{ display: 'grid', gap: '0.5rem' }}>
        {addons.map((a) => {
          const qty = quantities[a.id] ?? 0;
          return (
            <div key={a.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.6rem' }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: COLORS.title }}>{a.name}</div>
                <div style={{ fontSize: '0.72rem', color: COLORS.muted }}>+ {formatCurrency(Number(a.price))}</div>
              </div>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  border: `1px solid ${qty > 0 ? COLORS.accent : COLORS.line}`,
                  borderRadius: 10,
                  background: '#fff',
                  opacity: disabled ? 0.55 : 1,
                }}
              >
                <button
                  type="button"
                  aria-label={`Decrease ${a.name}`}
                  disabled={disabled || qty === 0}
                  onClick={() => onChange(a.id, qty - 1)}
                  style={stepBtn}
                >
                  <Minus size={13} />
                </button>
                <span style={{ minWidth: 22, textAlign: 'center', fontWeight: 700, fontSize: '0.82rem', color: COLORS.title }}>{qty}</span>
                <button
                  type="button"
                  aria-label={`Increase ${a.name}`}
                  disabled={disabled}
                  onClick={() => onChange(a.id, qty + 1)}
                  style={stepBtn}
                >
                  <Plus size={13} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}