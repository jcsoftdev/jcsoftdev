import type { Rgb } from '../accent';
import type { BoardInstances } from '../board/instances';
import type { PlanetPlacement } from '../placement';
import { PART_PROGRAM, TRACE_PROGRAM } from './atlas-shaders';
import { bakeBoardAtlas } from './board-atlas';
import { PLANET_PROGRAM, PLANET_UNIFORMS } from './planet-shader';
import { activateProgram, linkProgram, uniformsOf } from './program';
import { spinMatrix } from './spin';

const LIGHT_DIRECTION: Rgb = [0.64, 0.62, 0.1];
const WAKE_MS = 2800;
const TRACES_UNIT = 0;
const PARTS_UNIT = 1;

export interface PlanetPainter {
  paint(placement: PlanetPlacement, elapsedMs: number): void;
}

interface PainterOptions {
  faces: Promise<readonly BoardInstances[]>;
  accent: Rgb;
  signal: AbortSignal;
}

function wakeAt(elapsedMs: number): number {
  const progress = Math.min(elapsedMs / WAKE_MS, 1);
  return progress * progress * (3 - 2 * progress);
}

function normalized([x, y, z]: Rgb): Rgb {
  const length = Math.hypot(x, y, z);
  return [x / length, y / length, z / length];
}

function bindBoardTexture(gl: WebGL2RenderingContext, unit: number, texture: WebGLTexture): void {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture);
}

export async function createPlanetPainter(
  gl: WebGL2RenderingContext,
  { faces, accent, signal }: PainterOptions
): Promise<PlanetPainter> {
  const [planet, traces, parts, instances] = await Promise.all([
    linkProgram(gl, PLANET_PROGRAM, signal),
    linkProgram(gl, TRACE_PROGRAM, signal),
    linkProgram(gl, PART_PROGRAM, signal),
    faces,
  ]);
  const uniforms = uniformsOf(gl, planet, PLANET_UNIFORMS);
  const atlas = bakeBoardAtlas(gl, { traces, parts }, instances);
  gl.deleteProgram(traces);
  gl.deleteProgram(parts);
  bindBoardTexture(gl, TRACES_UNIT, atlas.traces);
  bindBoardTexture(gl, PARTS_UNIT, atlas.parts);

  activateProgram(gl, planet);
  gl.uniform1i(uniforms.uTraces, TRACES_UNIT);
  gl.uniform1i(uniforms.uParts, PARTS_UNIT);
  gl.uniform3f(uniforms.uAccent, ...accent);
  gl.uniform3f(uniforms.uLight, ...normalized(LIGHT_DIRECTION));

  return {
    paint({ canvas, center, radius, brightness }, elapsedMs) {
      const { width, height } = gl.canvas;
      const ratio = width / canvas.width;
      gl.viewport(0, 0, width, height);
      gl.uniform2f(uniforms.uCenter, center.x * ratio, height - center.y * ratio);
      gl.uniform1f(uniforms.uRadius, radius * ratio);
      gl.uniform1f(uniforms.uBrightness, brightness);
      gl.uniform1f(uniforms.uTime, elapsedMs / 1000);
      gl.uniform1f(uniforms.uWake, wakeAt(elapsedMs));
      gl.uniformMatrix3fv(uniforms.uSpin, false, spinMatrix(elapsedMs));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
