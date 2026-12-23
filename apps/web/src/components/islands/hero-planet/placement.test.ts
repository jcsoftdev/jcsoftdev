import { describe, expect, it } from 'vitest';
import { type PlanetFraming, placePlanet, type Size } from './placement';

const WIDE_CONTAINERS: Size[] = [
  { width: 1024, height: 768 },
  { width: 1166, height: 900 },
  { width: 1640, height: 1080 },
  { width: 2280, height: 1080 },
];
const STRIPS_BELOW_COPY: Size[] = [
  { width: 360, height: 190 },
  { width: 390, height: 221 },
  { width: 430, height: 320 },
  { width: 768, height: 360 },
];

const framed = (framing: PlanetFraming, sizes: Size[]) => sizes.map((size) => ({ framing, size }));

describe('placePlanet', () => {
  it.each(WIDE_CONTAINERS)('leaves the copy half clear at $width x $height', (container) => {
    const { canvas, center, radius } = placePlanet(container, 'beside-copy');
    expect(canvas.left + center.x - radius).toBeGreaterThanOrEqual(container.width * 0.5 - 1);
    expect(canvas.top + center.y - radius).toBeGreaterThan(0);
  });

  it.each(STRIPS_BELOW_COPY)('rises as a horizon in a $width x $height strip', (container) => {
    const { canvas, center, radius, signalSpot } = placePlanet(container, 'below-copy');
    const summit = canvas.top + center.y - radius;
    expect(canvas.left + center.x).toBeCloseTo(container.width / 2);
    expect(summit).toBeGreaterThan(radius * 0.2);
    expect(summit).toBeLessThan(container.height * 0.35);
    expect(canvas.top + signalSpot.y).toBeGreaterThan(summit);
    expect(canvas.top + signalSpot.y).toBeLessThan(container.height * 0.5);
  });

  it.each([
    ...framed('beside-copy', [...WIDE_CONTAINERS, { width: 0, height: 0 }]),
    ...framed('below-copy', [...STRIPS_BELOW_COPY, { width: 0, height: 0 }]),
  ])('keeps the canvas inside its container: $framing $size.width', ({ framing, size }) => {
    const { canvas } = placePlanet(size, framing);
    expect(canvas.left).toBeGreaterThanOrEqual(0);
    expect(canvas.top).toBeGreaterThanOrEqual(0);
    expect(canvas.width).toBeGreaterThan(0);
    expect(canvas.left + canvas.width).toBeLessThanOrEqual(Math.max(size.width, 1));
    expect(canvas.top + canvas.height).toBeLessThanOrEqual(Math.max(size.height, 1));
  });
});
