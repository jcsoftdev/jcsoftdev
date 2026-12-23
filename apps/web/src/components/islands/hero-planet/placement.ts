export interface Size {
  width: number;
  height: number;
}

export interface PlanetPlacement {
  canvas: { left: number; top: number; width: number; height: number };
  center: { x: number; y: number };
  radius: number;
  signalSpot: { x: number; y: number };
}

export type PlanetFraming = 'beside-copy' | 'below-copy';

export const CANVAS_MARGIN = 1.29;

const WIDE = {
  radiusByWidth: 0.218,
  radiusByHeight: 0.42,
  copyEdge: 0.52,
  centerY: 0.53,
};
const HORIZON = { radiusByWidth: 0.62, radiusByHeight: 1.1, headroom: 0.22 };
const SIGNAL_BESIDE_COPY = { x: -0.22, y: 0.12 };
const SIGNAL_ON_HORIZON = { x: -0.12, y: -0.84 };

function planetDisc({ width, height }: Size, framing: PlanetFraming) {
  if (framing === 'below-copy') {
    const radius = Math.min(width * HORIZON.radiusByWidth, height * HORIZON.radiusByHeight);
    const center = { x: width / 2, y: radius * (1 + HORIZON.headroom) };
    return { radius, center, signal: SIGNAL_ON_HORIZON };
  }
  const radius = Math.min(width * WIDE.radiusByWidth, height * WIDE.radiusByHeight);
  const x = Math.min(width * WIDE.copyEdge + radius, width - radius * CANVAS_MARGIN);
  return { radius, center: { x, y: height * WIDE.centerY }, signal: SIGNAL_BESIDE_COPY };
}

export function placePlanet(container: Size, framing: PlanetFraming): PlanetPlacement {
  const { radius, center, signal } = planetDisc(container, framing);
  const reach = radius * CANVAS_MARGIN;
  const left = Math.max(0, Math.floor(center.x - reach));
  const top = Math.max(0, Math.floor(center.y - reach));
  const right = Math.min(container.width, Math.ceil(center.x + reach));
  const bottom = Math.min(container.height, Math.ceil(center.y + reach));
  return {
    canvas: { left, top, width: Math.max(1, right - left), height: Math.max(1, bottom - top) },
    center: { x: center.x - left, y: center.y - top },
    radius,
    signalSpot: { x: center.x + signal.x * radius, y: center.y + signal.y * radius },
  };
}
