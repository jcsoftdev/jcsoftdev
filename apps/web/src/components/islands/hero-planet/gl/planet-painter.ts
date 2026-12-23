import type { Rgb } from '../accent';
import type { BoardInstances } from '../board/instances';
import type { Vec3 } from '../life/sphere';
import type { PlanetPlacement } from '../placement';
import { orbitPosition } from '../satellite/orbit';
import { LAUNCH_SECONDS } from '../story/story';
import { PART_PROGRAM, TRACE_PROGRAM } from './atlas-shaders';
import { bakeBoardAtlas } from './board-atlas';
import { type PlanetLayer, viewOf } from './planet-layer';
import { PLANET_PROGRAM, PLANET_UNIFORMS } from './planet-shader';
import { activateProgram, linkProgram, uniformsOf } from './program';
import { spinMatrix } from './spin';

const WAKE_MS = 2800;
const BELOW_HORIZON: Vec3 = [0, 0, -9];
const TRACES_UNIT = 0;
const PARTS_UNIT = 1;

export interface PlanetMoment {
  elapsedMs: number;
  turnMs: number;
}

export interface PlanetPainter {
  addLayer(layer: PlanetLayer): void;
  paint(placement: PlanetPlacement, moment: PlanetMoment): void;
}

interface PainterOptions {
  faces: Promise<readonly BoardInstances[]>;
  accent: Rgb;
  light: Rgb;
  signal: AbortSignal;
}

function eased(elapsedMs: number, durationMs: number): number {
  const progress = Math.min(Math.max(elapsedMs / durationMs, 0), 1);
  return progress * progress * (3 - 2 * progress);
}

function bindBoardTexture(gl: WebGL2RenderingContext, unit: number, texture: WebGLTexture): void {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture);
}

export async function createPlanetPainter(
  gl: WebGL2RenderingContext,
  { faces, accent, light, signal }: PainterOptions
): Promise<PlanetPainter> {
  const [planet, traces, parts, instances] = await Promise.all([
    linkProgram(gl, PLANET_PROGRAM, signal),
    linkProgram(gl, TRACE_PROGRAM, signal),
    linkProgram(gl, PART_PROGRAM, signal),
    faces,
  ]);
  const uniforms = uniformsOf(gl, planet, PLANET_UNIFORMS);
  const atlas = bakeBoardAtlas(gl, { traces, parts }, instances);
  const layers: PlanetLayer[] = [];
  gl.deleteProgram(traces);
  gl.deleteProgram(parts);
  bindBoardTexture(gl, TRACES_UNIT, atlas.traces);
  bindBoardTexture(gl, PARTS_UNIT, atlas.parts);

  activateProgram(gl, planet);
  gl.uniform1i(uniforms.uTraces, TRACES_UNIT);
  gl.uniform1i(uniforms.uParts, PARTS_UNIT);
  gl.uniform3f(uniforms.uAccent, ...accent);
  gl.uniform3f(uniforms.uLight, ...light);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  return {
    addLayer(layer) {
      layers.push(layer);
    },
    paint(placement, { elapsedMs, turnMs }) {
      const view = viewOf(gl, placement, { spin: spinMatrix(turnMs), elapsedMs });
      activateProgram(gl, planet);
      gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
      gl.uniform2f(uniforms.uCenter, ...view.center);
      gl.uniform1f(uniforms.uRadius, view.radius);
      gl.uniform1f(uniforms.uBrightness, view.brightness);
      gl.uniform1f(uniforms.uTime, elapsedMs / 1000);
      gl.uniform1f(uniforms.uWake, eased(elapsedMs, WAKE_MS));
      const orbitSeconds = elapsedMs / 1000 - LAUNCH_SECONDS;
      const satellite = orbitSeconds < 0 ? BELOW_HORIZON : orbitPosition(orbitSeconds);
      gl.uniform3f(uniforms.uSatellite, ...satellite);
      gl.uniformMatrix3fv(uniforms.uSpin, false, view.spin);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.enable(gl.BLEND);
      for (const layer of layers) layer.draw(view);
      gl.disable(gl.BLEND);
    },
  };
}
