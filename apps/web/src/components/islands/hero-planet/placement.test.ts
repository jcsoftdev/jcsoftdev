import { describe, expect, it } from 'vitest';
import { placePlanet } from './placement';

const WIDE_CONTAINERS = [
  { width: 784, height: 768 },
  { width: 1166, height: 900 },
  { width: 1640, height: 1080 },
  { width: 2280, height: 1080 },
];

describe('placePlanet', () => {
  it.each(WIDE_CONTAINERS)('leaves the copy half clear at $width x $height', (container) => {
    const { canvas, center, radius, brightness } = placePlanet(container);
    expect(canvas.left + center.x - radius).toBeGreaterThanOrEqual(container.width * 0.5 - 1);
    expect(canvas.top + center.y - radius).toBeGreaterThan(0);
    expect(brightness).toBe(1);
  });

  it.each([
    ...WIDE_CONTAINERS,
    { width: 390, height: 780 },
    { width: 0, height: 0 },
  ])('keeps the canvas inside $width x $height', (container) => {
    const { canvas } = placePlanet(container);
    expect(canvas.left).toBeGreaterThanOrEqual(0);
    expect(canvas.top).toBeGreaterThanOrEqual(0);
    expect(canvas.width).toBeGreaterThan(0);
    expect(canvas.left + canvas.width).toBeLessThanOrEqual(Math.max(container.width, 1));
    expect(canvas.top + canvas.height).toBeLessThanOrEqual(Math.max(container.height, 1));
  });

  it('dims the planet where it must sit behind the copy', () => {
    expect(placePlanet({ width: 640, height: 780 }).brightness).toBeLessThan(1);
  });
});
