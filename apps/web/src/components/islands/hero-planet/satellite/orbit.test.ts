import { describe, expect, it } from 'vitest';
import { CAMERA_DISTANCE } from '../gl/optics';
import { blend, cross, dot, normalize, type Vec3 } from '../life/sphere';
import { CANVAS_MARGIN } from '../placement';
import {
  ASCENT_SECONDS,
  GRAVITY,
  orbitPosition,
  SATELLITE_REACH,
  satellitePose,
  sunlightAt,
} from './orbit';

const LIGHT = normalize([0.64, 0.62, 0.1]);
const wholeFlight = Array.from({ length: 380 }, (_, step) => step / 4);
const coasting = wholeFlight.filter((seconds) => seconds > ASCENT_SECONDS + 0.5);
const STEP = 0.02;

function velocityAt(seconds: number): Vec3 {
  const change = blend(orbitPosition(seconds + STEP), orbitPosition(seconds - STEP), -1);
  return [change[0] / (2 * STEP), change[1] / (2 * STEP), change[2] / (2 * STEP)];
}

function discOf([x, y, z]: Vec3, scale: number) {
  const zoom = Math.sqrt(CAMERA_DISTANCE ** 2 - 1) / (CAMERA_DISTANCE - z);
  return { x: x * zoom, y: y * zoom, reach: SATELLITE_REACH * scale * zoom };
}

describe('orbital mechanics', () => {
  it('falls toward the centre of the planet with inverse-square gravity', () => {
    for (const seconds of coasting) {
      const position = orbitPosition(seconds);
      const [before, after] = [velocityAt(seconds - STEP), velocityAt(seconds + STEP)];
      const pull = GRAVITY / Math.hypot(...position) ** 3;
      for (const axis of [0, 1, 2] as const) {
        const acceleration = (after[axis] - before[axis]) / (2 * STEP);
        expect(acceleration).toBeCloseTo(-pull * position[axis], 6);
      }
    }
  });

  it('sweeps equal areas in equal times', () => {
    const areaRate = (seconds: number) =>
      Math.hypot(...cross(orbitPosition(seconds), velocityAt(seconds)));
    const reference = areaRate(10);
    for (const seconds of coasting) expect(areaRate(seconds)).toBeCloseTo(reference, 5);
  });

  it('reaches orbit without a jump in position or speed', () => {
    const [before, after] = [ASCENT_SECONDS - 0.05, ASCENT_SECONDS + 0.05];
    const gap = blend(velocityAt(after), velocityAt(before), -1);
    expect(Math.hypot(...gap)).toBeLessThan(0.01);
  });

  it('lifts off upward and flies nose first with the engine off in orbit', () => {
    const liftoff = satellitePose(0, LIGHT);
    const nose: Vec3 = [
      liftoff.attitude[0] ?? 0,
      liftoff.attitude[1] ?? 0,
      liftoff.attitude[2] ?? 0,
    ];
    expect(dot(nose, normalize(liftoff.position))).toBeGreaterThan(0.99);
    expect(liftoff.thrust).toBe(1);
    expect(satellitePose(ASCENT_SECONDS + 1, LIGHT).thrust).toBe(0);
  });
});

describe('satellite framing', () => {
  it('never leaves the canvas while it is in sight', () => {
    for (const seconds of wholeFlight) {
      const { position, scale } = satellitePose(seconds, LIGHT);
      const { x, y, reach } = discOf(position, scale);
      const isBehindPlanet = position[2] < 0 && Math.hypot(x, y) + reach < 1;
      if (isBehindPlanet) continue;
      expect(Math.max(Math.abs(x), Math.abs(y)) + reach).toBeLessThan(CANVAS_MARGIN);
    }
  });

  it('never touches the ground once it is in orbit', () => {
    for (const seconds of coasting) {
      const { position, scale } = satellitePose(seconds, LIGHT);
      expect(Math.hypot(...position) - SATELLITE_REACH * scale).toBeGreaterThan(1);
    }
  });

  it('goes dark in the shadow of the planet', () => {
    expect(sunlightAt([0, 0, 1.27], LIGHT)).toBe(1);
    expect(sunlightAt([-LIGHT[0] * 1.27, -LIGHT[1] * 1.27, -LIGHT[2] * 1.27], LIGHT)).toBe(0);
  });
});
