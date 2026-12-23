import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFrameLoop, type FrameTiming } from './frame-loop';

const INTERVAL_MS = 1000 / 30;
const DISPLAY_FRAME_MS = 1000 / 120;

let pending: Map<number, FrameRequestCallback>;
let clock: number;

function advanceDisplay(durationMs: number) {
  const end = clock + durationMs;
  while (clock < end) {
    clock += DISPLAY_FRAME_MS;
    const due = [...pending.values()];
    pending.clear();
    for (const callback of due) callback(clock);
  }
}

beforeEach(() => {
  pending = new Map();
  clock = 0;
  let nextHandle = 1;
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    pending.set(nextHandle, callback);
    return nextHandle++;
  });
  vi.stubGlobal('cancelAnimationFrame', (handle: number) => pending.delete(handle));
});

afterEach(() => vi.unstubAllGlobals());

describe('createFrameLoop', () => {
  it('caps a 120 Hz display at the requested rate', () => {
    const frames: FrameTiming[] = [];
    const loop = createFrameLoop({ intervalMs: INTERVAL_MS, onFrame: (f) => frames.push(f) });
    loop.setRunning(true);
    advanceDisplay(1000);
    expect(frames.length).toBeGreaterThanOrEqual(28);
    expect(frames.length).toBeLessThanOrEqual(30);
  });

  it('schedules nothing while stopped and resumes without a time jump', () => {
    const frames: FrameTiming[] = [];
    const loop = createFrameLoop({ intervalMs: INTERVAL_MS, onFrame: (f) => frames.push(f) });
    loop.setRunning(true);
    advanceDisplay(500);
    loop.setRunning(false);
    const elapsedAtPause = frames.at(-1)?.elapsedMs ?? 0;
    expect(pending.size).toBe(0);

    advanceDisplay(60_000);
    loop.setRunning(true);
    loop.setRunning(true);
    expect(pending.size).toBe(1);
    advanceDisplay(100);
    expect((frames.at(-1)?.elapsedMs ?? 0) - elapsedAtPause).toBeLessThan(150);
  });
});
