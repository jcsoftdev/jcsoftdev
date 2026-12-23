import { describe, expect, it } from 'vitest';
import { angleBetween, dot, sphereToSpot, spotToSphere, travel, type Vec3 } from './sphere';

const SIZE = 112;

describe('board spots on the sphere', () => {
  it.each(
    [0, 1, 2].flatMap((layer) => ([1, -1] as const).map((side) => ({ layer, side })))
  )('round-trips layer $layer side $side', ({ layer, side }) => {
    for (const [x, y] of [
      [3, 90],
      [56, 56],
      [101, 12],
    ] as const) {
      const spot = sphereToSpot(spotToSphere({ layer, side, x, y }, SIZE), SIZE);
      expect(spot).toMatchObject({ layer, side });
      expect(spot.x).toBeCloseTo(x, 6);
      expect(spot.y).toBeCloseTo(y, 6);
    }
  });
});

it('travels along the surface by the requested angle', () => {
  const start: Vec3 = [0, 0, 1];
  const { position, heading } = travel({ position: start, heading: [1, 0, 0] }, 0.4);
  expect(angleBetween(start, position)).toBeCloseTo(0.4, 6);
  expect(dot(position, heading)).toBeCloseTo(0, 6);
});
