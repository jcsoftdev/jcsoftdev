import { readAccent } from './accent';
import type { BoardInstances } from './board/instances';
import { loadFaces } from './board/load-faces';
import { createFrameLoop } from './frame-loop';
import { createPlanetPainter, type PlanetPainter } from './gl/planet-painter';
import { placePlanet } from './placement';
import { createResolutionGovernor, FRAME_INTERVAL_MS, pixelRatioFor } from './quality';
import { yieldToMainThread } from './yield-to-main-thread';

const STILL_FRAME_MS = 9000;
const FADE_IN = 'opacity 1200ms cubic-bezier(0.16, 1, 0.3, 1)';
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

const CONTEXT_OPTIONS: WebGLContextAttributes = {
  alpha: true,
  antialias: false,
  depth: false,
  stencil: false,
  premultipliedAlpha: true,
  powerPreference: 'low-power',
  failIfMajorPerformanceCaveat: true,
};

export function mountPlanet(container: HTMLElement): () => void {
  const lifetime = new AbortController();
  const { signal } = lifetime;
  const canvas = document.createElement('canvas');
  const governor = createResolutionGovernor();
  const motionPreference = window.matchMedia(REDUCED_MOTION);
  let placement = placePlanet({ width: container.clientWidth, height: container.clientHeight });
  let gl: WebGL2RenderingContext | null = null;
  let faces: Promise<BoardInstances[]> | null = null;
  let painter: PlanetPainter | null = null;
  let resolutionScale = 1;
  let elapsed = 0;
  let onScreen = true;

  const fitCanvas = () => {
    placement = placePlanet({ width: container.clientWidth, height: container.clientHeight });
    const { left, top, width, height } = placement.canvas;
    const ratio = pixelRatioFor(width * height, window.devicePixelRatio) * resolutionScale;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    canvas.style.left = `${left}px`;
    canvas.style.top = `${top}px`;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
  };

  const paint = () => {
    painter?.paint(placement, motionPreference.matches ? STILL_FRAME_MS : elapsed);
  };

  const loop = createFrameLoop({
    intervalMs: FRAME_INTERVAL_MS,
    onFrame: ({ elapsedMs, intervalMs }) => {
      elapsed = elapsedMs;
      const scale = governor.record(intervalMs);
      if (scale !== resolutionScale) {
        resolutionScale = scale;
        fitCanvas();
      }
      paint();
    },
  });

  const syncMotion = () => {
    const mayMove = !motionPreference.matches && onScreen && !document.hidden;
    loop.setRunning(painter !== null && mayMove);
    if (motionPreference.matches) paint();
  };

  const start = async () => {
    try {
      await yieldToMainThread();
      signal.throwIfAborted();
      gl ??= canvas.getContext('webgl2', CONTEXT_OPTIONS);
      if (!gl) return;
      faces ??= loadFaces(signal);
      painter = await createPlanetPainter(gl, { faces, accent: readAccent(container), signal });
      paint();
      canvas.style.opacity = '1';
      syncMotion();
    } catch (error) {
      if (!signal.aborted && !gl?.isContextLost()) console.error(error);
    }
  };

  const pauseForLostContext = (event: Event) => {
    event.preventDefault();
    painter = null;
    canvas.style.opacity = '0';
    syncMotion();
  };

  const resizeObserver = new ResizeObserver(() => {
    fitCanvas();
    paint();
  });
  const viewObserver = new IntersectionObserver((entries) => {
    onScreen = entries.at(-1)?.isIntersecting ?? true;
    syncMotion();
  });

  canvas.style.position = 'absolute';
  canvas.style.opacity = '0';
  if (!motionPreference.matches) canvas.style.transition = FADE_IN;
  container.append(canvas);
  fitCanvas();
  resizeObserver.observe(container);
  viewObserver.observe(container);
  document.addEventListener('visibilitychange', syncMotion, { signal });
  motionPreference.addEventListener('change', syncMotion, { signal });
  canvas.addEventListener('webglcontextlost', pauseForLostContext, { signal });
  canvas.addEventListener('webglcontextrestored', start, { signal });
  start();

  return () => {
    lifetime.abort();
    loop.setRunning(false);
    resizeObserver.disconnect();
    viewObserver.disconnect();
    canvas.remove();
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
