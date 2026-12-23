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
export const CANVAS_MARGIN = 1.29;

const WIDE = {
  radiusByWidth: 0.218,
  radiusByHeight: 0.42,
  copyEdge: 0.52,
  centerY: 0.53,
};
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
  const x = Math.min(width * WIDE.copyEdge + radius, width - radius * CANVAS_MARGIN);
  return { radius, center: { x, y: height * WIDE.centerY }, brightness: 1 };
}

export function placePlanet(container: Size): PlanetPlacement {
  const { radius, center, brightness } = planetDisc(container);
  const reach = radius * CANVAS_MARGIN;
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
