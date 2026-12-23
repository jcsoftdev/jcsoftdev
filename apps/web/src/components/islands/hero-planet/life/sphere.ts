export type Vec3 = readonly [number, number, number];

export interface BoardSpot {
  layer: number;
  side: 1 | -1;
  x: number;
  y: number;
}

export interface Pose {
  position: Vec3;
  heading: Vec3;
}

const QUARTER_TURN = Math.PI / 2;

export function dot(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function blend(a: Vec3, b: Vec3, weight: number): Vec3 {
  return [a[0] + b[0] * weight, a[1] + b[1] * weight, a[2] + b[2] * weight];
}

export function cross(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

export function normalize([x, y, z]: Vec3): Vec3 {
  const length = Math.hypot(x, y, z) || 1;
  return [x / length, y / length, z / length];
}

export function angleBetween(a: Vec3, b: Vec3): number {
  return Math.acos(Math.min(1, Math.max(-1, dot(a, b))));
}

export function alongSurface(position: Vec3, direction: Vec3): Vec3 {
  return normalize(blend(direction, position, -dot(direction, position)));
}

export function headingToward(from: Vec3, to: Vec3): Vec3 {
  return alongSurface(from, to);
}

export function turned({ position, heading }: Pose, radians: number): Vec3 {
  const left = cross(position, heading);
  return normalize([
    heading[0] * Math.cos(radians) + left[0] * Math.sin(radians),
    heading[1] * Math.cos(radians) + left[1] * Math.sin(radians),
    heading[2] * Math.cos(radians) + left[2] * Math.sin(radians),
  ]);
}

export function travel({ position, heading }: Pose, radians: number): Pose {
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  const next = normalize([
    position[0] * cos + heading[0] * sin,
    position[1] * cos + heading[1] * sin,
    position[2] * cos + heading[2] * sin,
  ]);
  return { position: next, heading: alongSurface(next, heading) };
}

export function radiansPerCell(size: number): number {
  return QUARTER_TURN / size;
}

export function spotToSphere({ layer, side, x, y }: BoardSpot, size: number): Vec3 {
  const u = side * Math.tan((x / size - 0.5) * QUARTER_TURN);
  const v = side * Math.tan((y / size - 0.5) * QUARTER_TURN);
  if (layer === 0) return normalize([side, u, v]);
  if (layer === 1) return normalize([v, side, u]);
  return normalize([u, v, side]);
}

export function sphereToSpot([x, y, z]: Vec3, size: number): BoardSpot {
  const [ax, ay, az] = [Math.abs(x), Math.abs(y), Math.abs(z)];
  const layer = ax > ay && ax > az ? 0 : ay > az ? 1 : 2;
  const [u, v, w] = layer === 0 ? [y, z, x] : layer === 1 ? [z, x, y] : [x, y, z];
  return {
    layer,
    side: w < 0 ? -1 : 1,
    x: (Math.atan(u / w) / QUARTER_TURN + 0.5) * size,
    y: (Math.atan(v / w) / QUARTER_TURN + 0.5) * size,
  };
}

const NORTH: Vec3 = [0.31, 0.9, 0.3];

export function facingNorth(position: Vec3): Vec3 {
  return alongSurface(position, NORTH);
}
