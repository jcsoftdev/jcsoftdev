export const MAX_PIXEL_RATIO = 1.75;
export const MIN_PIXEL_RATIO = 0.75;
export const FRAME_INTERVAL_MS = 1000 / 30;

const MAX_PIXELS = 2_600_000;
const SAMPLE_FRAMES = 45;
const LATE_FACTOR = 1.6;
const STEP_DOWN = 0.75;
const MIN_SCALE = STEP_DOWN ** 2;

export function pixelRatioFor(cssPixels: number, devicePixelRatio: number): number {
  const affordable = Math.sqrt(MAX_PIXELS / Math.max(cssPixels, 1));
  return Math.max(MIN_PIXEL_RATIO, Math.min(devicePixelRatio, MAX_PIXEL_RATIO, affordable));
}

export interface ResolutionGovernor {
  record(intervalMs: number): number;
}

export function createResolutionGovernor(): ResolutionGovernor {
  let scale = 1;
  let samples: number[] = [];
  return {
    record(intervalMs) {
      samples.push(intervalMs);
      if (samples.length < SAMPLE_FRAMES) return scale;
      const median = [...samples].sort((a, b) => a - b)[SAMPLE_FRAMES >> 1] ?? 0;
      samples = [];
      if (median > FRAME_INTERVAL_MS * LATE_FACTOR) scale = Math.max(MIN_SCALE, scale * STEP_DOWN);
      return scale;
    },
  };
}
