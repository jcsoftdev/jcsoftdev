import { describe, expect, it } from 'vitest';
import {
  createResolutionGovernor,
  FRAME_INTERVAL_MS,
  MAX_PIXEL_RATIO,
  MIN_PIXEL_RATIO,
  pixelRatioFor,
} from './quality';

const FRAMES = 200;

function scaleAfter(intervals: number[]): number {
  const governor = createResolutionGovernor();
  return intervals.reduce((_, interval) => governor.record(interval), 1);
}

describe('pixelRatioFor', () => {
  it.each([
    ['standard display', 600_000, 1, 1],
    ['retina display is capped', 600_000, 3, MAX_PIXEL_RATIO],
    ['huge canvas never drops below the floor', 40_000_000, 2, MIN_PIXEL_RATIO],
  ])('%s', (_name, cssPixels, devicePixelRatio, expected) => {
    expect(pixelRatioFor(cssPixels, devicePixelRatio)).toBe(expected);
  });
});

describe('createResolutionGovernor', () => {
  it('keeps full resolution on time and through isolated hitches', () => {
    const intervals = Array.from({ length: FRAMES }, (_, index) =>
      index % 20 === 0 ? 400 : FRAME_INTERVAL_MS
    );
    expect(scaleAfter(intervals)).toBe(1);
  });

  it('steps down when frames stay late, but not without limit', () => {
    const late = (count: number) => Array.from({ length: count }, () => FRAME_INTERVAL_MS * 3);
    expect(scaleAfter(late(45))).toBe(0.75);
    expect(scaleAfter(late(2000))).toBe(0.5625);
  });
});
