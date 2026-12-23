import { BOARD_SIZE } from '../board/board';
import { type BoardInstances, PART_STRIDE, TRACE_STRIDE } from '../board/instances';
import { activateProgram } from './program';

const TEXELS_PER_CELL = 8;
const FLOAT_BYTES = 4;
const LEADING_COMPONENTS = 4;
const QUAD_VERTICES = 4;
const MAX_ANISOTROPY = 8;

export interface AtlasPrograms {
  traces: WebGLProgram;
  parts: WebGLProgram;
}

export interface BoardAtlas {
  traces: WebGLTexture;
  parts: WebGLTexture;
}

interface InstancedDraw {
  program: WebGLProgram;
  instances: Float32Array;
  stride: number;
}

function createLayeredTexture(gl: WebGL2RenderingContext, size: number, layers: number) {
  const texture = gl.createTexture();
  const levels = Math.floor(Math.log2(size)) + 1;
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture);
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, levels, gl.RGBA8, size, size, layers);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const anisotropic = gl.getExtension('EXT_texture_filter_anisotropic');
  if (anisotropic) {
    const supported: number = gl.getParameter(anisotropic.MAX_TEXTURE_MAX_ANISOTROPY_EXT);
    const anisotropy = Math.min(supported, MAX_ANISOTROPY);
    gl.texParameterf(gl.TEXTURE_2D_ARRAY, anisotropic.TEXTURE_MAX_ANISOTROPY_EXT, anisotropy);
  }
  return texture;
}

function drawInstances(
  gl: WebGL2RenderingContext,
  { program, instances, stride }: InstancedDraw
): void {
  const vertexArray = gl.createVertexArray();
  const buffer = gl.createBuffer();
  gl.bindVertexArray(vertexArray);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, instances, gl.STATIC_DRAW);
  const byteStride = stride * FLOAT_BYTES;
  const trailing = stride - LEADING_COMPONENTS;
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, LEADING_COMPONENTS, gl.FLOAT, false, byteStride, 0);
  gl.vertexAttribDivisor(0, 1);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(
    1,
    trailing,
    gl.FLOAT,
    false,
    byteStride,
    LEADING_COMPONENTS * FLOAT_BYTES
  );
  gl.vertexAttribDivisor(1, 1);
  activateProgram(gl, program);
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, QUAD_VERTICES, instances.length / stride);
  gl.bindVertexArray(null);
  gl.deleteVertexArray(vertexArray);
  gl.deleteBuffer(buffer);
}

function attachLayer(gl: WebGL2RenderingContext, texture: WebGLTexture, layer: number): void {
  gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, texture, 0, layer);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
}

export function bakeBoardAtlas(
  gl: WebGL2RenderingContext,
  programs: AtlasPrograms,
  faces: readonly BoardInstances[]
): BoardAtlas {
  const texels = BOARD_SIZE * TEXELS_PER_CELL;
  const traces = createLayeredTexture(gl, texels, faces.length);
  const parts = createLayeredTexture(gl, texels, faces.length);
  const framebuffer = gl.createFramebuffer();
  const depth = gl.createRenderbuffer();

  gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, texels, texels);
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
  gl.viewport(0, 0, texels, texels);
  gl.clearColor(0, 0, 0, 0);

  gl.enable(gl.DEPTH_TEST);
  for (const [layer, { traces: instances }] of faces.entries()) {
    attachLayer(gl, traces, layer);
    drawInstances(gl, { program: programs.traces, instances, stride: TRACE_STRIDE });
  }
  gl.disable(gl.DEPTH_TEST);

  gl.enable(gl.BLEND);
  gl.blendEquation(gl.MAX);
  for (const [layer, { parts: instances }] of faces.entries()) {
    attachLayer(gl, parts, layer);
    drawInstances(gl, { program: programs.parts, instances, stride: PART_STRIDE });
  }
  gl.blendEquation(gl.FUNC_ADD);
  gl.disable(gl.BLEND);

  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(framebuffer);
  gl.deleteRenderbuffer(depth);
  for (const texture of [traces, parts]) {
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  }
  return { traces, parts };
}
