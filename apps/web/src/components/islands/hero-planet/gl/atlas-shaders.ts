import { BOARD_SIZE } from '../board/board';
import type { ProgramSource } from './program';

export const DISTANCE_RANGE = 1.5;
export const ALONG_STEPS_PER_CELL = 64;

const HEADER = `#version 300 es
precision highp float;
const float CELLS = ${BOARD_SIZE.toFixed(1)};
const float RANGE = ${DISTANCE_RANGE.toFixed(1)};
float encodeDistance(float d) { return clamp(0.5 - d / (2.0 * RANGE), 0.0, 1.0); }
`;

export const TRACE_PROGRAM: ProgramSource = {
  vertex: `${HEADER}
layout(location = 0) in vec4 aSpan;
layout(location = 1) in vec3 aNet;
out vec2 vCell;
flat out vec4 vSpan;
flat out vec3 vNet;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vec2 along = normalize(aSpan.zw - aSpan.xy);
  vec2 across = vec2(-along.y, along.x);
  float reach = RANGE + aNet.y;
  vCell = mix(aSpan.xy - along * reach, aSpan.zw + along * reach, corner.x)
    + across * reach * (corner.y * 2.0 - 1.0);
  vSpan = aSpan;
  vNet = aNet;
  gl_Position = vec4(vCell / CELLS * 2.0 - 1.0, 0.0, 1.0);
}`,
  fragment: `${HEADER}
in vec2 vCell;
flat in vec4 vSpan;
flat in vec3 vNet;
out vec4 outColor;
void main() {
  vec2 span = vSpan.zw - vSpan.xy;
  float t = clamp(dot(vCell - vSpan.xy, span) / dot(span, span), 0.0, 1.0);
  float d = distance(vCell, vSpan.xy + span * t) - vNet.y;
  if (d > RANGE) discard;
  float steps = floor((vNet.x + t * length(span)) * ${ALONG_STEPS_PER_CELL}.0);
  outColor = vec4(encodeDistance(d), floor(steps / 256.0) / 255.0, mod(steps, 256.0) / 255.0, vNet.z);
  gl_FragDepth = clamp((d + 1.0) / (RANGE + 1.0), 0.0, 1.0);
}`,
};

export const PART_PROGRAM: ProgramSource = {
  vertex: `${HEADER}
layout(location = 0) in vec4 aBox;
layout(location = 1) in vec3 aPart;
out vec2 vLocal;
flat out vec2 vHalf;
flat out vec3 vPart;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  vHalf = aBox.zw;
  vPart = aPart;
  vLocal = corner * (vHalf + RANGE);
  gl_Position = vec4((aBox.xy + vLocal) / CELLS * 2.0 - 1.0, 0.0, 1.0);
}`,
  fragment: `${HEADER}
in vec2 vLocal;
flat in vec2 vHalf;
flat in vec3 vPart;
out vec4 outColor;
void main() {
  vec2 q = abs(vLocal) - vHalf + vPart.x;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - vPart.x;
  float coded = encodeDistance(d);
  outColor = vec4(
    vPart.y == 0.0 ? coded : 0.0,
    vPart.y == 1.0 ? coded : 0.0,
    vPart.y == 2.0 ? coded : 0.0,
    vPart.y == 0.0 && d < 0.4 ? vPart.z : 0.0
  );
}`,
};
