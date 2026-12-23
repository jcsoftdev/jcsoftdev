export interface FrameTiming {
  elapsedMs: number;
  intervalMs: number;
}

interface FrameLoopOptions {
  intervalMs: number;
  onFrame: (timing: FrameTiming) => void;
}

export interface FrameLoop {
  setRunning(running: boolean): void;
}

const DUE_TOLERANCE_MS = 2;

export function createFrameLoop({ intervalMs, onFrame }: FrameLoopOptions): FrameLoop {
  let handle = 0;
  let previous: number | null = null;
  let elapsedMs = 0;

  const tick = (now: number) => {
    handle = requestAnimationFrame(tick);
    if (previous === null) {
      previous = now;
      return;
    }
    const sinceLastFrame = now - previous;
    if (sinceLastFrame < intervalMs - DUE_TOLERANCE_MS) return;
    previous = now;
    elapsedMs += sinceLastFrame;
    onFrame({ elapsedMs, intervalMs: sinceLastFrame });
  };

  return {
    setRunning(running) {
      if (running === (handle !== 0)) return;
      if (running) {
        previous = null;
        handle = requestAnimationFrame(tick);
        return;
      }
      cancelAnimationFrame(handle);
      handle = 0;
    },
  };
}
