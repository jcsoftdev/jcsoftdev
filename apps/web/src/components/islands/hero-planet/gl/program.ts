export interface ProgramSource {
  vertex: string;
  fragment: string;
}

const COMPLETION_POLL_MS = 60;

function compileShader(gl: WebGL2RenderingContext, type: GLenum, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('WebGL shader allocation failed');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

async function waitForLink(
  gl: WebGL2RenderingContext,
  program: WebGLProgram,
  signal: AbortSignal
): Promise<void> {
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  if (!parallel) return;
  while (!gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR) && !gl.isContextLost()) {
    await new Promise((resolve) => setTimeout(resolve, COMPLETION_POLL_MS));
    signal.throwIfAborted();
  }
}

export async function linkProgram(
  gl: WebGL2RenderingContext,
  { vertex, fragment }: ProgramSource,
  signal: AbortSignal
): Promise<WebGLProgram> {
  const program = gl.createProgram();
  const shaders = [
    compileShader(gl, gl.VERTEX_SHADER, vertex),
    compileShader(gl, gl.FRAGMENT_SHADER, fragment),
  ];
  for (const shader of shaders) gl.attachShader(program, shader);
  gl.linkProgram(program);
  await waitForLink(gl, program, signal);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const logs = [gl.getProgramInfoLog(program), ...shaders.map((s) => gl.getShaderInfoLog(s))];
    throw new Error(`WebGL program failed to link: ${logs.filter(Boolean).join(' ')}`);
  }
  for (const shader of shaders) gl.deleteShader(shader);
  return program;
}

export function activateProgram(gl: WebGL2RenderingContext, program: WebGLProgram): void {
  const { useProgram: activate } = gl;
  activate.call(gl, program);
}

export function uniformsOf<Name extends string>(
  gl: WebGL2RenderingContext,
  program: WebGLProgram,
  names: readonly Name[]
): Record<Name, WebGLUniformLocation | null> {
  const entries = names.map((name) => [name, gl.getUniformLocation(program, name)] as const);
  return Object.fromEntries(entries) as Record<Name, WebGLUniformLocation | null>;
}
