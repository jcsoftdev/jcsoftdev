import type { PlanetPlacement } from '../placement';

export interface View {
  gl: WebGL2RenderingContext;
  center: readonly [number, number];
  radius: number;
  brightness: number;
  spin: Float32Array;
  elapsedMs: number;
}

export interface PlanetLayer {
  draw(view: View): void;
}

export function viewOf(
  gl: WebGL2RenderingContext,
  { canvas, center, radius, brightness }: PlanetPlacement,
  frame: Pick<View, 'spin' | 'elapsedMs'>
): View {
  const ratio = gl.canvas.width / canvas.width;
  return {
    gl,
    center: [center.x * ratio, gl.canvas.height - center.y * ratio],
    radius: radius * ratio,
    brightness,
    ...frame,
  };
}
