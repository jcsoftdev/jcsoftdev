import type { Rgb } from '../accent';
import { satellitePose } from '../satellite/orbit';
import { LAUNCH_SECONDS } from '../story/story';
import { createBrandTexture } from './brand-texture';
import type { PlanetLayer } from './planet-layer';
import { activateProgram, linkProgram, uniformsOf } from './program';
import { SATELLITE_PROGRAM, SATELLITE_UNIFORMS } from './satellite-shader';

const BRAND_UNIT = 2;
const QUAD_VERTICES = 4;

interface SatelliteLayerOptions {
  accent: Rgb;
  light: Rgb;
  signal: AbortSignal;
}

export async function createSatelliteLayer(
  gl: WebGL2RenderingContext,
  { accent, light, signal }: SatelliteLayerOptions
): Promise<PlanetLayer> {
  const program = await linkProgram(gl, SATELLITE_PROGRAM, signal);
  const uniforms = uniformsOf(gl, program, SATELLITE_UNIFORMS);
  await createBrandTexture(gl, BRAND_UNIT);
  signal.throwIfAborted();

  activateProgram(gl, program);
  gl.uniform1i(uniforms.uBrand, BRAND_UNIT);
  gl.uniform3f(uniforms.uAccent, ...accent);
  gl.uniform3f(uniforms.uLight, ...light);

  return {
    draw({ center, radius, brightness, elapsedMs }) {
      const seconds = elapsedMs / 1000;
      if (seconds < LAUNCH_SECONDS) return;
      const pose = satellitePose(seconds - LAUNCH_SECONDS, light);
      const { position, scale, attitude, sunlight, thrust } = pose;
      activateProgram(gl, program);
      gl.uniform2f(uniforms.uViewport, gl.canvas.width, gl.canvas.height);
      gl.uniform2f(uniforms.uCenter, ...center);
      gl.uniform1f(uniforms.uRadius, radius);
      gl.uniform1f(uniforms.uBrightness, brightness);
      gl.uniform1f(uniforms.uTime, seconds);
      gl.uniform1f(uniforms.uSunlight, sunlight);
      gl.uniform1f(uniforms.uThrust, thrust);
      gl.uniform3f(uniforms.uPosition, ...position);
      gl.uniform1f(uniforms.uScale, scale);
      gl.uniformMatrix3fv(uniforms.uAttitude, false, attitude);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTICES);
    },
  };
}
