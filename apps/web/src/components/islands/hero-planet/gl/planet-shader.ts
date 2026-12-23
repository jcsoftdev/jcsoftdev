import { BOARD_SIZE } from '../board/board';
import { SATELLITE_SCALE } from '../satellite/orbit';
import { ALONG_STEPS_PER_CELL, DISTANCE_RANGE } from './atlas-shaders';
import { OPTICS } from './optics';
import type { ProgramSource } from './program';

export const PLANET_UNIFORMS = [
  'uTraces',
  'uParts',
  'uCenter',
  'uRadius',
  'uSpin',
  'uLight',
  'uAccent',
  'uTime',
  'uWake',
  'uBrightness',
  'uSatellite',
] as const;

export const PLANET_PROGRAM: ProgramSource = {
  vertex: `#version 300 es
void main() {
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`,
  fragment: `#version 300 es
precision highp float;
precision highp sampler2DArray;

uniform sampler2DArray uTraces;
uniform sampler2DArray uParts;
uniform vec2 uCenter;
uniform float uRadius;
uniform mat3 uSpin;
uniform vec3 uLight;
uniform vec3 uAccent;
uniform float uTime;
uniform float uWake;
uniform float uBrightness;
uniform vec3 uSatellite;
out vec4 outColor;
${OPTICS}
const float PI = 3.14159265;
const float CELLS = ${BOARD_SIZE.toFixed(1)};
const float RANGE = ${DISTANCE_RANGE.toFixed(1)};
const float CHIP_HEIGHT = 1.5;
const float BEVEL = 0.3;
const float TRACE_HEIGHT = 0.12;
const float RELIEF_STEP = 0.18;
const float PACKET_SPACING = 38.0;
const float PACKET_SPEED = 7.0;
const float CLUSTER_LOD = 5.0;
const float WINDOWS_PER_CELL = 2.0;
const float SATELLITE_SHADOW = ${(SATELLITE_SCALE * 0.9).toFixed(4)};

const vec3 MASK = vec3(0.005, 0.006, 0.008);
const vec3 POUR = vec3(0.013, 0.015, 0.019);
const vec3 COPPER = vec3(0.30, 0.33, 0.37);
const vec3 PLATING = vec3(0.62, 0.62, 0.60);
const vec3 PACKAGE = vec3(0.014, 0.015, 0.018);
const vec3 LID = vec3(0.040, 0.044, 0.052);
const vec3 KEY = vec3(1.0, 0.98, 0.95);

struct Patch {
  int layer;
  vec2 cell;
  vec2 dx;
  vec2 dy;
  float footprint;
};

float decodeDistance(float coded) { return (0.5 - coded) * 2.0 * RANGE; }

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float satelliteShade(vec3 n) {
  vec3 toSatellite = uSatellite - n;
  float along = dot(toSatellite, uLight);
  float miss = length(toSatellite - uLight * along);
  return 1.0 - 0.75 * step(0.0, along) * smoothstep(SATELLITE_SHADOW * 1.5, SATELLITE_SHADOW * 0.3, miss);
}

int dominantAxis(vec3 q) {
  vec3 a = abs(q);
  if (a.x > a.y && a.x > a.z) return 0;
  return a.y > a.z ? 1 : 2;
}

vec3 toFace(vec3 q, int axis) { return axis == 0 ? q.yzx : axis == 1 ? q.zxy : q.xyz; }
vec3 fromFace(vec3 f, int axis) { return axis == 0 ? f.zxy : axis == 1 ? f.yzx : f.xyz; }

vec2 faceCell(vec3 q, int axis) {
  vec3 f = toFace(q, axis);
  return (atan(f.xy / f.z) * (2.0 / PI) + 0.5) * CELLS;
}

vec4 sampleBoard(sampler2DArray board, Patch p, vec2 offset) {
  return textureGrad(board, vec3((p.cell + offset) / CELLS, p.layer), p.dx / CELLS, p.dy / CELLS);
}

float coverage(float d, float footprint) { return clamp(0.5 - d / footprint, 0.0, 1.0); }

float relief(vec4 traces, vec4 parts) {
  float chip = CHIP_HEIGHT * smoothstep(0.0, BEVEL, -decodeDistance(parts.r));
  float lid = 0.25 * smoothstep(1.0, 1.2, -decodeDistance(parts.r)) * step(0.4, parts.a);
  float pad = 0.2 * smoothstep(-0.05, 0.1, -decodeDistance(parts.g));
  float trace = TRACE_HEIGHT * smoothstep(-0.05, 0.08, -decodeDistance(traces.r));
  return chip + lid + max(pad, trace);
}

float chipShadow(Patch p, vec2 lightCell, float elevation, float chip) {
  vec2 reach = lightCell / max(elevation, 0.16) * CHIP_HEIGHT;
  reach *= min(1.0, 4.5 / max(length(reach), 0.001));
  float nearest = RANGE;
  for (int i = 1; i <= 3; i++) {
    nearest = min(nearest, decodeDistance(sampleBoard(uParts, p, reach * float(i) / 3.0).r));
  }
  return 1.0 - 0.85 * (1.0 - chip) * smoothstep(0.35, -0.35, nearest);
}

float clusterActivity(vec3 q) {
  float wave = sin(q.x * 3.1 + uTime * 0.11 + 1.3 * q.y)
    + sin(q.y * 3.7 - uTime * 0.07 + 1.0 + q.z)
    + sin(q.z * 3.3 + uTime * 0.09 + 2.0 - q.x);
  return smoothstep(-0.6, 1.7, wave);
}

float packets(Patch p) {
  ivec2 texel = ivec2(clamp(p.cell / CELLS, 0.0, 0.9999) * vec2(textureSize(uTraces, 0).xy));
  vec4 net = texelFetch(uTraces, ivec3(texel, p.layer), 0);
  float code = floor(net.a * 255.0 + 0.5);
  float bus = floor(code / 8.0);
  float lane = mod(code, 8.0);
  float busSeed = hash(vec2(bus, float(p.layer) + 3.0));
  float along = (floor(net.g * 255.0 + 0.5) * 256.0 + floor(net.b * 255.0 + 0.5))
    / ${ALONG_STEPS_PER_CELL}.0;
  float speed = PACKET_SPEED * mix(0.7, 1.4, busSeed);
  float behind = mod(uTime * speed + busSeed * 173.0 - lane * 1.6 - along, PACKET_SPACING);
  float body = exp(-behind * 0.42) * smoothstep(0.0, 0.35, behind);
  return body * step(0.25, hash(vec2(bus, float(p.layer) + 11.0))) * step(0.01, net.r);
}

vec3 windows(Patch p, float finish, float inside, float activity) {
  vec2 lattice = p.cell * WINDOWS_PER_CELL;
  vec2 id = floor(lattice);
  vec2 local = abs(fract(lattice) - 0.5) - vec2(0.36, 0.24);
  float chipSeed = floor(finish * 255.0 + 0.5) + float(p.layer) * 17.0;
  vec2 blockSpan = 4.0 + floor(vec2(hash(vec2(chipSeed, 1.0)), hash(vec2(chipSeed, 2.0))) * 3.0);
  vec2 street = step(0.5, mod(id, blockSpan));
  float seed = hash(id + chipSeed);
  float blockSeed = hash(floor(id / blockSpan) + chipSeed * 3.0);
  float footprint = p.footprint * WINDOWS_PER_CELL;
  float pane = coverage(max(local.x, local.y) * 1.4, max(footprint, 0.05));
  float detail = smoothstep(1.6, 0.6, footprint);
  float awake = max(activity, 0.25 + 0.35 * hash(vec2(chipSeed, 5.0)));
  float breathing = 0.7 + 0.3 * sin(uTime * mix(0.2, 0.8, blockSeed) + seed * 40.0);
  float lit = smoothstep(blockSeed - 0.25, blockSeed + 0.35, awake) * (0.12 + seed * seed) * breathing;
  float glow = mix(0.05 * awake, pane * street.x * street.y * lit, detail) * inside * uWake;
  return mix(uAccent, vec3(1.0), 0.12 + 0.7 * step(0.86, seed) * detail) * glow;
}

vec3 surface(vec3 n, vec3 view, vec3 q, vec3 qdx, vec3 qdy) {
  Patch p;
  p.layer = dominantAxis(q);
  p.cell = faceCell(q, p.layer);
  p.dx = faceCell(q + qdx, p.layer) - p.cell;
  p.dy = faceCell(q + qdy, p.layer) - p.cell;
  p.footprint = clamp(sqrt(length(p.dx) * length(p.dy)), 0.02, 4.0);

  vec4 traces = sampleBoard(uTraces, p, vec2(0.0));
  vec4 parts = sampleBoard(uParts, p, vec2(0.0));
  float traceD = decodeDistance(traces.r);
  float chipD = decodeDistance(parts.r);
  float viaD = decodeDistance(parts.b);
  float edge = max(p.footprint, 0.04);

  float chip = coverage(chipD, edge);
  float trace = coverage(traceD, edge) * (1.0 - chip);
  float pad = coverage(decodeDistance(parts.g), edge) * (1.0 - chip);
  float via = coverage(viaD, edge) * (1.0 - chip);
  float drill = coverage(viaD + 0.2, edge) * (1.0 - chip);
  float copperNear = min(min(traceD, viaD), min(chipD - 0.5, decodeDistance(parts.g)));
  float pour = 1.0 - coverage(copperNear - 0.42, edge);

  float side = sign(toFace(q, p.layer).z);
  vec3 axisU = fromFace(vec3(side, 0.0, 0.0), p.layer);
  vec3 axisV = fromFace(vec3(0.0, side, 0.0), p.layer);
  vec3 tangentU = normalize(axisU - q * dot(axisU, q));
  vec3 tangentV = normalize(axisV - q * dot(axisV, q));
  vec3 light = uSpin * uLight;
  vec3 eye = uSpin * view;
  float elevation = dot(q, light);
  vec2 lightCell = vec2(dot(tangentU, light), dot(tangentV, light));

  float height = relief(traces, parts);
  vec2 slope = vec2(
    relief(sampleBoard(uTraces, p, vec2(RELIEF_STEP, 0.0)), sampleBoard(uParts, p, vec2(RELIEF_STEP, 0.0))),
    relief(sampleBoard(uTraces, p, vec2(0.0, RELIEF_STEP)), sampleBoard(uParts, p, vec2(0.0, RELIEF_STEP)))
  ) - height;
  slope *= smoothstep(1.6, 0.4, p.footprint) / RELIEF_STEP * 0.45;
  vec3 bumped = normalize(q - tangentU * slope.x - tangentV * slope.y);

  float lid = chip * step(0.4, parts.a) * smoothstep(-0.95, -1.05, chipD);
  vec3 albedo = mix(MASK, POUR, pour);
  albedo = mix(albedo, COPPER, trace * 0.8);
  albedo = mix(albedo, PLATING, max(pad, via));
  albedo = mix(albedo, MASK * 0.3, drill);
  albedo = mix(albedo, mix(PACKAGE, LID, lid), chip);
  float metal = max(max(trace, pad), via * (1.0 - drill));

  float day = smoothstep(-0.02, 0.10, elevation);
  float shadow = chipShadow(p, lightCell, elevation, chip) * satelliteShade(n);
  float diffuse = max(dot(bumped, light), 0.0) * day * shadow;
  vec3 halfway = normalize(light + eye);
  float facing = max(dot(bumped, halfway), 0.0);
  float gloss = pow(facing, 18.0) * 0.022 + pow(facing, 160.0) * 0.22;
  vec3 lit = KEY * (albedo * diffuse * 2.6 + mix(vec3(gloss), albedo * gloss * 30.0, metal) * day * shadow);

  float night = 1.0 - smoothstep(-0.12, 0.22, elevation);
  float activity = clusterActivity(q) * uWake;
  float cluster = textureLod(uParts, vec3(p.cell / CELLS, p.layer), CLUSTER_LOD).r;
  float halo = exp(-max(traceD, 0.0) * 4.5) * (1.0 - chip);
  float packet = packets(p) * uWake * smoothstep(0.12, 0.5, dot(n, view));
  float core = max(trace, via * step(traceD, 0.3));

  vec3 hot = mix(uAccent, vec3(1.0), 0.72);
  vec3 emission = uAccent * albedo * 0.12 * night;
  emission += uAccent * core * (0.02 + activity * 0.34) * night;
  emission += uAccent * cluster * cluster * activity * 0.45 * night * (1.0 - 0.75 * chip);
  emission += (hot * core * 3.6 + uAccent * halo * 1.1) * packet * mix(0.35, 1.0, night);
  emission += windows(p, parts.a, lid, activity) * mix(0.2, 5.0, night)
    * smoothstep(0.02, 0.3, dot(n, view));

  return lit + emission;
}

void main() {
  vec2 disc = (gl_FragCoord.xy - uCenter) / uRadius;
  float r = length(disc);
  vec3 ray = rayThrough(disc);
  vec3 origin = vec3(0.0, 0.0, CAMERA);
  float approach = -dot(origin, ray);
  float reach = 1.0 - (CAMERA * CAMERA - approach * approach);
  vec3 n = normalize(origin + ray * (approach - sqrt(max(reach, 0.0))));
  vec3 q = uSpin * n;
  vec3 qdx = dFdx(q);
  vec3 qdy = dFdy(q);
  vec3 limb = vec3(disc / max(r, 0.0001), 0.0);

  float cover = clamp((1.0 - r) * uRadius + 0.5, 0.0, 1.0);
  float sunward = smoothstep(-0.55, 0.75, dot(limb, normalize(uLight)));
  vec3 color = vec3(0.0);
  if (cover > 0.0) {
    color = surface(n, -ray, q, qdx, qdy);
    float grazing = pow(1.0 - max(dot(n, -ray), 0.0), 5.0);
    color += mix(uAccent, vec3(1.0), 0.25 * sunward) * grazing * (0.06 + 1.05 * sunward);
  }
  float outside = max(r - 1.0, 0.0);
  float halo = exp(-outside * 95.0) * 0.5 + exp(-outside * 22.0) * 0.045;
  halo *= smoothstep(0.16, 0.08, outside);
  vec3 air = uAccent * halo * (0.04 + sunward * 0.96);

  vec3 composed = mix(air, color, cover) * uBrightness;
  vec3 mapped = develop(composed);
  mapped += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
  float alpha = max(cover, max(mapped.r, max(mapped.g, mapped.b)));
  outColor = vec4(clamp(mapped, 0.0, alpha), alpha);
}`,
};
