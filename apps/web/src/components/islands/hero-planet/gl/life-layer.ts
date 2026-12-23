import type { Rgb } from '../accent';
import type { Civilization } from '../life/civilization';
import { createLifeInstances, LIFE_STRIDE } from '../life/life-instances';
import { LIFE_PROGRAM, LIFE_UNIFORMS } from './life-shader';
import type { PlanetLayer } from './planet-layer';
import { activateProgram, linkProgram, uniformsOf } from './program';

const FLOAT_BYTES = 4;
const ATTRIBUTE_COMPONENTS = 4;
const QUAD_VERTICES = 4;

interface LifeLayerOptions {
  civilization: Civilization;
  accent: Rgb;
  light: Rgb;
  signal: AbortSignal;
}

export async function createLifeLayer(
  gl: WebGL2RenderingContext,
  { civilization, accent, light, signal }: LifeLayerOptions
): Promise<PlanetLayer> {
  const program = await linkProgram(gl, LIFE_PROGRAM, signal);
  const uniforms = uniformsOf(gl, program, LIFE_UNIFORMS);
  const instancesOf = createLifeInstances();
  const vertexArray = gl.createVertexArray();
  const buffer = gl.createBuffer();

  gl.bindVertexArray(vertexArray);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  for (let slot = 0; slot * ATTRIBUTE_COMPONENTS < LIFE_STRIDE; slot++) {
    const start = slot * ATTRIBUTE_COMPONENTS;
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(
      slot,
      Math.min(ATTRIBUTE_COMPONENTS, LIFE_STRIDE - start),
      gl.FLOAT,
      false,
      LIFE_STRIDE * FLOAT_BYTES,
      start * FLOAT_BYTES
    );
    gl.vertexAttribDivisor(slot, 1);
  }
  gl.bindVertexArray(null);

  activateProgram(gl, program);
  gl.uniform3f(uniforms.uAccent, ...accent);
  gl.uniform3f(uniforms.uLight, ...light);

  return {
    draw({ center, radius, brightness, spin, elapsedMs }) {
      const { values, count } = instancesOf(civilization, spin);
      activateProgram(gl, program);
      gl.uniform2f(uniforms.uViewport, gl.canvas.width, gl.canvas.height);
      gl.uniform2f(uniforms.uCenter, ...center);
      gl.uniform1f(uniforms.uRadius, radius);
      gl.uniform1f(uniforms.uBrightness, brightness);
      gl.uniform1f(uniforms.uTime, elapsedMs / 1000);
      gl.uniformMatrix3fv(uniforms.uSpin, false, spin);
      gl.bindVertexArray(vertexArray);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, values.subarray(0, count * LIFE_STRIDE), gl.DYNAMIC_DRAW);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, QUAD_VERTICES, count);
      gl.bindVertexArray(null);
    },
  };
}
