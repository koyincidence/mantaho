import type { Pin } from '../Components/LocationPicker';

// Approximate bounding box ng Pangasinan. Dapat kapareho ng values sa backend (StoreOrderRequest).
export const SERVICE_AREA = {
  name: 'Pangasinan',
  minLat: 15.5,
  maxLat: 16.5,
  minLng: 119.7,
  maxLng: 120.9,
};

export const OUT_OF_AREA_MESSAGE = `Sorry, we only deliver within ${SERVICE_AREA.name}.`;

export function isInServiceArea(pin: Pin | null | undefined): boolean {
  if (!pin) return false;
  return (
    pin.lat >= SERVICE_AREA.minLat &&
    pin.lat <= SERVICE_AREA.maxLat &&
    pin.lng >= SERVICE_AREA.minLng &&
    pin.lng <= SERVICE_AREA.maxLng
  );
}