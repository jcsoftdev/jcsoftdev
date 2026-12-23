import { describe, expect, it } from 'vitest';
import { FALLBACK_ACCENT, luminousAccent } from './accent';

describe('luminousAccent', () => {
  it('lifts a dark light-theme accent so it still glows on the dark hero', () => {
    const lifted = luminousAccent([0, 0.3, 0.6]);
    expect(Math.max(...lifted)).toBeCloseTo(0.85);
    expect(lifted[1]).toBeLessThan(lifted[2]);
  });

  it('leaves an already bright accent alone', () => {
    expect(luminousAccent([1, 1, 1])).toEqual([1, 1, 1]);
  });

  it('falls back when the accent is black', () => {
    expect(luminousAccent([0, 0, 0])).toEqual(FALLBACK_ACCENT);
  });
});
