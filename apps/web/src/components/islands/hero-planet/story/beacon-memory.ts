import type { Vec3 } from '../life/sphere';

const STORAGE_KEY = 'living-planet:beacons';
export const MAX_BEACONS = 5;

function isSurfacePoint(value: unknown): value is Vec3 {
  return (
    Array.isArray(value) &&
    value.length === 3 &&
    value.every(Number.isFinite) &&
    Math.abs(Math.hypot(...value) - 1) < 0.01
  );
}

export function recallBeacons(): Vec3[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(stored) ? stored.filter(isSurfacePoint).slice(-MAX_BEACONS) : [];
  } catch {
    return [];
  }
}

export function rememberBeacons(beacons: readonly Vec3[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(beacons.slice(-MAX_BEACONS)));
  } catch {
    return;
  }
}
