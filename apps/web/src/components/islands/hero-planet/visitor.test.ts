import { describe, expect, it } from 'vitest';
import { spinMatrix, turnFacing } from './gl/spin';
import { dot, normalize } from './life/sphere';
import { placePlanet } from './placement';
import { surfaceUnder } from './visitor';

const placement = placePlanet({ width: 1440, height: 789 }, 'beside-copy');
const { canvas, center, radius } = placement;
const middle = { x: canvas.left + center.x, y: canvas.top + center.y };

it('turns the planet until a remembered beacon faces the visitor', () => {
  const beacon = normalize([0.6, 0.1, -0.7]);
  const spin = spinMatrix(turnFacing(beacon));
  const towardViewer = [6, 7, 8].map((index) => spin[index] ?? 0) as [number, number, number];
  expect(dot(beacon, towardViewer)).toBeGreaterThan(0.99);
});

describe('surfaceUnder', () => {
  it('finds the point that faces the visitor and follows the spin', () => {
    const spin = spinMatrix(12_000);
    const facing = surfaceUnder(middle, placement, spin);
    expect(facing?.[0]).toBeCloseTo(spin[6] ?? 0, 5);
    expect(facing?.[1]).toBeCloseTo(spin[7] ?? 0, 5);
    expect(facing?.[2]).toBeCloseTo(spin[8] ?? 0, 5);
  });

  it('finds nothing outside the disc', () => {
    const outside = { x: middle.x - radius * 1.05, y: middle.y };
    expect(surfaceUnder(outside, placement, spinMatrix(0))).toBeNull();
  });
});
