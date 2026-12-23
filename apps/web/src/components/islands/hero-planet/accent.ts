export type Rgb = readonly [number, number, number];

export const FALLBACK_ACCENT: Rgb = [0, 0.36, 1];

const MIN_PEAK = 0.85;
const ACCENT_PROPERTY = '--color-accent';

function toLinear(channel: number): number {
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

export function luminousAccent(srgb: Rgb): Rgb {
  const linear = [toLinear(srgb[0]), toLinear(srgb[1]), toLinear(srgb[2])] as const;
  const peak = Math.max(...linear);
  if (peak === 0) return FALLBACK_ACCENT;
  const lift = Math.max(1, MIN_PEAK / peak);
  return [linear[0] * lift, linear[1] * lift, linear[2] * lift];
}

export function readAccent(element: Element): Rgb {
  const declared = getComputedStyle(element).getPropertyValue(ACCENT_PROPERTY).trim();
  if (!CSS.supports('color', declared)) return FALLBACK_ACCENT;
  const swatch = document.createElement('canvas');
  swatch.width = 1;
  swatch.height = 1;
  const context = swatch.getContext('2d');
  if (!context) return FALLBACK_ACCENT;
  context.fillStyle = declared;
  context.fillRect(0, 0, 1, 1);
  const [red = 0, green = 0, blue = 0] = context.getImageData(0, 0, 1, 1).data;
  return luminousAccent([red / 255, green / 255, blue / 255]);
}
