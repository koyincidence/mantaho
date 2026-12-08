import { useState } from 'react';
import { router } from '@inertiajs/react';

interface OnlineOrderingToggleProps {
  enabled: boolean;
  /** true para sa admin lang. Ang staff ay status lang ang makikita. */
  canToggle: boolean;
}

export default function OnlineOrderingToggle({ enabled, canToggle }: OnlineOrderingToggleProps) {
  const [busy, setBusy] = useState(false);

  function toggle() {
    if (!canToggle || busy) return;
    if (enabled && !confirm('Turn OFF online ordering? Customers will not be able to place new orders.')) return;

    router.patch(
      '/settings/online-ordering',
      { enabled: !enabled },
      {
        preserveScroll: true,
        onStart: () => setBusy(true),
        onFinish: () => setBusy(false),
      },
    );
  }

  const on = { bg: '#dcf1e2', text: '#1f7a45', knob: '#1f7a45' };
  const off = { bg: '#fbe0dc', text: '#c0392b', knob: '#c0392b' };
  const c = enabled ? on : off;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      aria-label="Online ordering"
      disabled={!canToggle || busy}
      onClick={toggle}
      title={canToggle ? 'Click to turn online ordering on or off' : 'Only the admin can change this'}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.6rem',
        padding: '0.45rem 0.9rem 0.45rem 0.5rem',
        borderRadius: 999,
        border: 'none',
        background: c.bg,
        color: c.text,
        fontWeight: 800,
        fontSize: '0.8rem',
        cursor: canToggle ? 'pointer' : 'default',
        opacity: busy ? 0.6 : 1,
        transition: 'background 0.2s ease, color 0.2s ease',
      }}
    >
      <span
        style={{
          position: 'relative',
          width: 36,
          height: 20,
          borderRadius: 999,
          background: 'rgba(255,255,255,0.7)',
          flexShrink: 0,
        }}
      >
        <span
          style={{
            position: 'absolute',
            top: 2,
            left: enabled ? 18 : 2,
            width: 16,
            height: 16,
            borderRadius: '50%',
            background: c.knob,
            transition: 'left 0.2s ease, background 0.2s ease',
          }}
        />
      </span>
      Online ordering: {enabled ? 'ON' : 'OFF'}
    </button>
  );
}