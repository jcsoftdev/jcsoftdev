export interface Size {
  width: number;
  height: number;
}

export interface PlanetPlacement {
  canvas: { left: number; top: number; width: number; height: number };
  center: { x: number; y: number };
  radius: number;
  brightness: number;
}

const NARROW_WIDTH = 720;
const HALO_MARGIN = 1.16;

const WIDE = { radiusByWidth: 0.38, radiusByHeight: 0.46, copyEdge: 0.5, crop: 0.3, centerY: 0.52 };
const NARROW = { radiusByWidth: 0.62, centerX: 1, centerY: 0.2, brightness: 0.55 };

function planetDisc({ width, height }: Size) {
  if (width < NARROW_WIDTH) {
    return {
      radius: width * NARROW.radiusByWidth,
      center: { x: width * NARROW.centerX, y: height * NARROW.centerY },
      brightness: NARROW.brightness,
    };
  }
  const radius = Math.min(width * WIDE.radiusByWidth, height * WIDE.radiusByHeight);
  const x = Math.min(width * WIDE.copyEdge + radius, width - radius * WIDE.crop);
  return { radius, center: { x, y: height * WIDE.centerY }, brightness: 1 };
}

export function placePlanet(container: Size): PlanetPlacement {
  const { radius, center, brightness } = planetDisc(container);
  const reach = radius * HALO_MARGIN;
  const left = Math.max(0, Math.floor(center.x - reach));
  const top = Math.max(0, Math.floor(center.y - reach));
  const right = Math.min(container.width, Math.ceil(center.x + reach));
  const bottom = Math.min(container.height, Math.ceil(center.y + reach));
  return {
    canvas: { left, top, width: Math.max(1, right - left), height: Math.max(1, bottom - top) },
    center: { x: center.x - left, y: center.y - top },
    radius,
    brightness,
  };
}
