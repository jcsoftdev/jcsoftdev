import { CAMERA_DISTANCE } from './gl/optics';
import { normalize, type Vec3 } from './life/sphere';
import type { PlanetPlacement } from './placement';

const CONTROLS = 'a, button, summary, input, [role="button"]';

export interface ScreenPoint {
  x: number;
  y: number;
}

export function surfaceUnder(
  { x, y }: ScreenPoint,
  { canvas, center, radius }: PlanetPlacement,
  spin: Float32Array
): Vec3 | null {
  const discX = (x - canvas.left - center.x) / radius;
  const discY = (canvas.top + center.y - y) / radius;
  const scale = 1 / Math.sqrt(CAMERA_DISTANCE ** 2 - 1);
  const ray = normalize([discX * scale, discY * scale, -1]);
  const approach = -CAMERA_DISTANCE * ray[2];
  const depth = 1 - (CAMERA_DISTANCE ** 2 - approach ** 2);
  if (depth <= 0) return null;
  const reach = approach - Math.sqrt(depth);
  const facing: Vec3 = [ray[0] * reach, ray[1] * reach, CAMERA_DISTANCE + ray[2] * reach];
  const component = (row: number) =>
    (spin[row] ?? 0) * facing[0] +
    (spin[row + 3] ?? 0) * facing[1] +
    (spin[row + 6] ?? 0) * facing[2];
  return normalize([component(0), component(1), component(2)]);
}

interface PointerOptions {
  container: HTMLElement;
  isOverPlanet: (point: ScreenPoint) => boolean;
  onCall: (point: ScreenPoint) => void;
  signal: AbortSignal;
}

export function trackPointer({ container, isOverPlanet, onCall, signal }: PointerOptions): {
  current(): ScreenPoint | null;
} {
  const stage = container.closest('section') ?? container;
  let pointer: ScreenPoint | null = null;
  const locate = ({ clientX, clientY }: MouseEvent): ScreenPoint => {
    const { left, top } = container.getBoundingClientRect();
    return { x: clientX - left, y: clientY - top };
  };
  stage.addEventListener(
    'pointermove',
    (event) => {
      pointer = locate(event);
      stage.toggleAttribute('data-over-planet', isOverPlanet(pointer));
    },
    { signal, passive: true }
  );
  stage.addEventListener(
    'pointerleave',
    () => {
      pointer = null;
    },
    { signal }
  );
  stage.addEventListener(
    'click',
    (event) => {
      if (event.target instanceof Element && event.target.closest(CONTROLS)) return;
      onCall(locate(event));
    },
    { signal }
  );
  return { current: () => pointer };
}
