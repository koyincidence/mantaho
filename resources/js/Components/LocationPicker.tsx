import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import type { Map as LeafletMap, Marker as LeafletMarker } from 'leaflet';
import { Crosshair, MapPin, X } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import { COLORS } from '../lib/storefront';
import { OUT_OF_AREA_MESSAGE, SERVICE_AREA, isInServiceArea } from '../lib/serviceArea';

export interface Pin {
  lat: number;
  lng: number;
}

interface LocationPickerProps {
  value: Pin | null;
  onChange: (pin: Pin | null) => void;
  /** Optional: tinatawag kapag pinindot ang "Fill address from pin" */
  onAddress?: (address: string) => void;
}

type LeafletModule = typeof import('leaflet');

// Default na gitna ng mapa kapag wala pang pin. (Urdaneta City, Pangasinan)
const DEFAULT_CENTER: Pin = { lat: 15.9758, lng: 120.5711 };

const PIN_SVG = `<svg width="32" height="42" viewBox="0 0 32 42" xmlns="http://www.w3.org/2000/svg"><path d="M16 0C7.2 0 0 7.1 0 15.8 0 27.5 16 42 16 42s16-14.5 16-26.2C32 7.1 24.8 0 16 0z" fill="#d9822b"/><circle cx="16" cy="15.5" r="6" fill="#fff"/></svg>`;

const smallBtn: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '0.35rem',
  padding: '0.4rem 0.75rem',
  borderRadius: 999,
  border: `1px solid ${COLORS.line}`,
  background: '#fff',
  color: COLORS.brown,
  fontSize: '0.74rem',
  fontWeight: 700,
  cursor: 'pointer',
};

async function loadLeaflet(): Promise<LeafletModule> {
  const mod = (await import('leaflet')) as unknown as { default?: LeafletModule } & LeafletModule;
  return mod.default ?? mod;
}

export default function LocationPicker({ value, onChange, onAddress }: LocationPickerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markerRef = useRef<LeafletMarker | null>(null);
  const leafletRef = useRef<LeafletModule | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const [locating, setLocating] = useState(false);
  const [filling, setFilling] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const outOfArea = value !== null && !isInServiceArea(value);

  function putMarker(lat: number, lng: number) {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!L || !map) return;

    if (markerRef.current) {
      markerRef.current.setLatLng([lat, lng]);
      return;
    }

    const marker = L.marker([lat, lng], {
      draggable: true,
      icon: L.divIcon({ className: 'mm-pin', html: PIN_SVG, iconSize: [32, 42], iconAnchor: [16, 42] }),
    }).addTo(map);

    marker.on('dragend', () => {
      const p = marker.getLatLng();
      onChangeRef.current({ lat: p.lat, lng: p.lng });
    });

    markerRef.current = marker;
  }

  function dropPin(lat: number, lng: number) {
    putMarker(lat, lng);
    onChangeRef.current({ lat, lng });
  }

  // Create the map once
  useEffect(() => {
    let cancelled = false;

    (async () => {
      const L = await loadLeaflet();
      if (cancelled || !containerRef.current) return;
      leafletRef.current = L;

      const start = value ?? DEFAULT_CENTER;
      const map = L.map(containerRef.current).setView([start.lat, start.lng], value ? 17 : 11);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(map);

      // Ipakita ang delivery area (dashed na kahon)
      L.rectangle(
        [
          [SERVICE_AREA.minLat, SERVICE_AREA.minLng],
          [SERVICE_AREA.maxLat, SERVICE_AREA.maxLng],
        ],
        { color: '#d9822b', weight: 2, dashArray: '6 6', fill: false, interactive: false },
      ).addTo(map);

      map.on('click', (e) => dropPin(e.latlng.lat, e.latlng.lng));

      mapRef.current = map;
      if (value) putMarker(value.lat, value.lng);
    })();

    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the marker in sync when the value changes from outside (e.g. cleared)
  useEffect(() => {
    if (value) {
      putMarker(value.lat, value.lng);
    } else if (markerRef.current) {
      markerRef.current.remove();
      markerRef.current = null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value?.lat, value?.lng]);

  function useMyLocation() {
    setMessage(null);
    if (!('geolocation' in navigator)) {
      setMessage('Your browser does not support GPS location. Tap the map instead.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        dropPin(latitude, longitude);
        mapRef.current?.setView([latitude, longitude], 17);
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        setMessage(
          err.code === err.PERMISSION_DENIED
            ? 'Location access was blocked. Allow it in your browser, or tap the map to drop a pin.'
            : 'Could not get your location. Tap the map to drop a pin instead.',
        );
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  async function fillAddress() {
    if (!value || !onAddress) return;
    setMessage(null);
    setFilling(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${value.lat}&lon=${value.lng}`,
        { headers: { Accept: 'application/json' } },
      );
      const data = (await res.json()) as { display_name?: string };
      if (data.display_name) onAddress(data.display_name);
      else setMessage('No address found for this spot. Please type it in.');
    } catch {
      setMessage('Could not look up the address. Please type it in.');
    } finally {
      setFilling(false);
    }
  }

  function clearPin() {
    setMessage(null);
    onChange(null);
  }

  return (
    <div>
      <div style={{ ...labelStyle }}>Pin your location</div>

      <div
        ref={containerRef}
        style={{
          height: 220,
          width: '100%',
          borderRadius: 12,
          border: `1px solid ${outOfArea ? COLORS.red : COLORS.line}`,
          overflow: 'hidden',
          position: 'relative',
          zIndex: 0,
        }}
      />

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.5rem' }}>
        <button type="button" onClick={useMyLocation} disabled={locating} style={smallBtn}>
          <Crosshair size={13} />
          {locating ? 'Locating…' : 'Use my location'}
        </button>
        {onAddress && (
          <button type="button" onClick={fillAddress} disabled={!value || filling} style={{ ...smallBtn, opacity: value ? 1 : 0.5 }}>
            <MapPin size={13} />
            {filling ? 'Looking up…' : 'Fill address from pin'}
          </button>
        )}
        {value && (
          <button type="button" onClick={clearPin} style={{ ...smallBtn, color: COLORS.muted }}>
            <X size={13} />
            Clear pin
          </button>
        )}
      </div>

      <div style={{ fontSize: '0.7rem', color: COLORS.muted, marginTop: '0.4rem' }}>
        {value
          ? `Pinned: ${value.lat.toFixed(5)}, ${value.lng.toFixed(5)} · drag the pin to adjust.`
          : `Tap the map or use your GPS. We deliver only inside the dashed area (${SERVICE_AREA.name}).`}
      </div>
      {outOfArea && (
        <div role="alert" style={{ fontSize: '0.72rem', color: COLORS.red, marginTop: '0.3rem', fontWeight: 600 }}>
          {OUT_OF_AREA_MESSAGE} Move the pin inside the dashed area.
        </div>
      )}
      {message && <div style={{ fontSize: '0.72rem', color: COLORS.red, marginTop: '0.3rem' }}>{message}</div>}
    </div>
  );
}

const labelStyle: CSSProperties = {
  fontSize: '0.74rem',
  fontWeight: 600,
  color: COLORS.muted,
  margin: '1rem 0 0.4rem',
};