import { type Rgb, readAccent } from './accent';
import type { BoardInstances } from './board/instances';
import { loadFaces } from './board/load-faces';
import { createFrameLoop } from './frame-loop';
import { createLifeLayer } from './gl/life-layer';
import { createPlanetPainter, type PlanetPainter } from './gl/planet-painter';
import { createSatelliteLayer } from './gl/satellite-layer';
import { spinMatrix, turnFacing } from './gl/spin';
import { createInhabitants, type Inhabitants } from './life/inhabitants';
import { normalize } from './life/sphere';
import { placePlanet } from './placement';
import { createResolutionGovernor, FRAME_INTERVAL_MS, pixelRatioFor } from './quality';
import { recallBeacons, rememberBeacons } from './story/beacon-memory';
import { chapterAt, RETURN_SECONDS, type StoryMoment } from './story/story';
import { type ScreenPoint, surfaceUnder, trackPointer } from './visitor';
import { yieldToMainThread } from './yield-to-main-thread';

const LIGHT: Rgb = normalize([0.64, 0.62, 0.1]);
const STILL_FRAME_MS = 20000;
const TURN_EASE_MS = 260;
const FADE_IN = 'opacity 1200ms cubic-bezier(0.16, 1, 0.3, 1)';
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
const BESIDE_COPY = '(min-width: 64rem)';

const CONTEXT_OPTIONS: WebGLContextAttributes = {
  alpha: true,
  antialias: false,
  depth: false,
  stencil: false,
  premultipliedAlpha: true,
  powerPreference: 'low-power',
  failIfMajorPerformanceCaveat: true,
};

export interface PlanetStage {
  sendSignal(): void;
  setPaused(isPaused: boolean): void;
  dispose(): void;
}

export function mountPlanet(
  container: HTMLElement,
  onStory: (moment: StoryMoment) => void
): PlanetStage {
  const lifetime = new AbortController();
  const { signal } = lifetime;
  const canvas = document.createElement('canvas');
  const governor = createResolutionGovernor();
  const motionPreference = window.matchMedia(REDUCED_MOTION);
  const besideCopy = window.matchMedia(BESIDE_COPY);
  const placeInContainer = () =>
    placePlanet(
      { width: container.clientWidth, height: container.clientHeight },
      besideCopy.matches ? 'beside-copy' : 'below-copy'
    );
  let placement = placeInContainer();
  let gl: WebGL2RenderingContext | null = null;
  let faces: Promise<BoardInstances[]> | null = null;
  let painter: PlanetPainter | null = null;
  let inhabitants: Inhabitants | null = null;
  let resolutionScale = 1;
  const beaconsBefore = recallBeacons();
  const isReturning = beaconsBefore.length > 0;
  const startsAtMs = isReturning ? RETURN_SECONDS * 1000 : 0;
  const lastBeacon = beaconsBefore.at(-1);
  let elapsed = startsAtMs;
  let turn = lastBeacon ? turnFacing(lastBeacon) : 0;
  let turnPace = 1;
  let story: StoryMoment | null = null;
  let heardBy = 0;
  let isPaused = false;
  let onScreen = true;

  const fitCanvas = () => {
    placement = placeInContainer();
    const { left, top, width, height } = placement.canvas;
    const ratio = pixelRatioFor(width * height, window.devicePixelRatio) * resolutionScale;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    canvas.style.left = `${left}px`;
    canvas.style.top = `${top}px`;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
  };

  const planetUnder = (point: ScreenPoint) =>
    onScreen ? surfaceUnder(point, placement, spinMatrix(turn)) : null;

  const callFrom = (point: ScreenPoint) => {
    if (motionPreference.matches || isPaused) return;
    const position = planetUnder(point);
    const listeners = position ? (inhabitants?.callTo(position) ?? 0) : 0;
    if (!inhabitants || listeners === 0) return;
    heardBy = listeners;
    rememberBeacons(inhabitants.civilization.beacons.map((beacon) => beacon.position));
  };

  const pointer = trackPointer({
    container,
    signal,
    isOverPlanet: (point) => planetUnder(point) !== null,
    onCall: callFrom,
  });

  const tellStory = (seconds: number) => {
    const chapter = chapterAt({
      seconds,
      isReturning,
      isAnswering: inhabitants?.isAnswering ?? false,
      hasAnswered: heardBy > 0,
    });
    if (story?.chapter === chapter && story.heardBy === heardBy) return;
    story = { chapter, heardBy };
    onStory(story);
  };

  const paint = () => {
    const isStill = motionPreference.matches;
    const moment = isStill ? STILL_FRAME_MS : elapsed;
    const point = isStill ? null : pointer.current();
    const visitorAt = point && surfaceUnder(point, placement, spinMatrix(isStill ? moment : turn));
    inhabitants?.liveUntil(moment / 1000, visitorAt);
    painter?.paint(placement, { elapsedMs: moment, turnMs: isStill ? moment : turn });
    if (painter) tellStory(moment / 1000);
  };

  const catchUpWithStillFrame = async (world: Inhabitants) => {
    for (let second = 1; second * 1000 <= STILL_FRAME_MS; second++) {
      world.liveUntil(second, null);
      await yieldToMainThread();
      signal.throwIfAborted();
    }
  };

  const populate = async (context: WebGL2RenderingContext, target: PlanetPainter) => {
    const chips = (await (faces ?? [])).map((face) => face.chips);
    await yieldToMainThread();
    signal.throwIfAborted();
    inhabitants ??= createInhabitants({
      faces: chips,
      beacons: beaconsBefore,
      settledFor: startsAtMs / 1000,
    });
    if (motionPreference.matches) await catchUpWithStillFrame(inhabitants);
    const look = { accent: readAccent(container), light: LIGHT, signal };
    const { civilization } = inhabitants;
    const layers = await Promise.all([
      createLifeLayer(context, { ...look, civilization }),
      createSatelliteLayer(context, look),
    ]);
    for (const layer of layers) target.addLayer(layer);
  };

  const loop = createFrameLoop({
    intervalMs: FRAME_INTERVAL_MS,
    onFrame: ({ elapsedMs, intervalMs }) => {
      const frameMs = startsAtMs + elapsedMs - elapsed;
      elapsed += frameMs;
      const point = pointer.current();
      const isAttending =
        inhabitants?.isAnswering || (point !== null && planetUnder(point) !== null);
      turnPace += ((isAttending ? 0 : 1) - turnPace) * Math.min(1, frameMs / TURN_EASE_MS);
      turn += frameMs * turnPace;
      const scale = governor.record(intervalMs);
      if (scale !== resolutionScale) {
        resolutionScale = scale;
        fitCanvas();
      }
      paint();
    },
  });

  const syncMotion = () => {
    const mayMove = !isPaused && !motionPreference.matches && onScreen && !document.hidden;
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
      painter = await createPlanetPainter(gl, {
        faces,
        accent: readAccent(container),
        light: LIGHT,
        signal,
      });
      paint();
      canvas.style.opacity = '1';
      syncMotion();
      await populate(gl, painter);
      if (motionPreference.matches) paint();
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
    if (container.clientWidth === 0) return;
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

  return {
    sendSignal() {
      const { canvas: frame, signalSpot } = placement;
      callFrom({ x: frame.left + signalSpot.x, y: frame.top + signalSpot.y });
    },
    setPaused(paused) {
      isPaused = paused;
      syncMotion();
    },
    dispose() {
      lifetime.abort();
      loop.setRunning(false);
      resizeObserver.disconnect();
      viewObserver.disconnect();
      canvas.remove();
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
