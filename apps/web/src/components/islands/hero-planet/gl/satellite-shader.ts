import { SATELLITE_REACH } from '../satellite/orbit';
import { OPTICS } from './optics';
import type { ProgramSource } from './program';

export const SATELLITE_UNIFORMS = [
  'uViewport',
  'uCenter',
  'uRadius',
  'uPosition',
  'uScale',
  'uAttitude',
  'uLight',
  'uAccent',
  'uSunlight',
  'uThrust',
  'uTime',
  'uBrightness',
  'uBrand',
] as const;

const SHARED = `
const float REACH = ${SATELLITE_REACH.toFixed(2)};
uniform vec2 uCenter;
uniform float uRadius;
uniform vec3 uPosition;
uniform float uScale;
${OPTICS}`;

export const SATELLITE_PROGRAM: ProgramSource = {
  vertex: `#version 300 es
precision highp float;
uniform vec2 uViewport;
${SHARED}
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  float reach = REACH * uScale * 1.06 / (CAMERA - uPosition.z) / discScale();
  vec2 pixel = uCenter + (toDisc(uPosition) + corner * reach) * uRadius;
  gl_Position = vec4(pixel / uViewport * 2.0 - 1.0, 0.0, 1.0);
}`,
  fragment: `#version 300 es
precision highp float;
uniform mat3 uAttitude;
uniform vec3 uLight;
uniform vec3 uAccent;
uniform float uSunlight;
uniform float uThrust;
uniform float uTime;
uniform float uBrightness;
uniform sampler2D uBrand;
out vec4 outColor;
${SHARED}
const float PI = 3.14159265;
const int STEPS = 64;
const float WING_TILT = 0.55;

const float HULL = 1.0;
const float FOIL = 2.0;
const float SOLAR = 3.0;
const float DARK = 4.0;
const float LENS = 5.0;
const float STRIP = 6.0;
const float NOZZLE = 7.0;
const float DISH = 8.0;
const float BEACON = 9.0;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

mat2 rotation(float angle) {
  float c = cos(angle);
  float s = sin(angle);
  return mat2(c, -s, s, c);
}

float box(vec3 p, vec3 halfSize, float radius) {
  vec3 q = abs(p) - halfSize + radius;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - radius;
}

float chamfered(vec3 p, vec3 halfSize, float cut) {
  vec2 q = abs(p.yz);
  return max(box(p, halfSize, 0.02), (q.x + q.y - (halfSize.y + halfSize.z - cut)) * 0.7071);
}

float rod(vec3 p, vec3 a, vec3 b, float radius) {
  vec3 span = b - a;
  return length(p - a - span * clamp(dot(p - a, span) / dot(span, span), 0.0, 1.0)) - radius;
}

float drum(float along, float radial, float halfLength, float radius) {
  vec2 q = vec2(abs(along) - halfLength, radial - radius);
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0));
}

vec3 toWing(vec3 p) {
  p.x += 0.12;
  p.xz = rotation(WING_TILT) * p.xz;
  return p;
}

vec2 nearer(vec2 a, vec2 b) { return a.x < b.x ? a : b; }

vec2 scene(vec3 p) {
  float radial = length(p.yz);
  vec2 hit = vec2(chamfered(p, vec3(0.92, 0.33, 0.33), 0.16), HULL);

  hit = nearer(hit, vec2(drum(p.x - 1.0, radial, 0.1, 0.25), FOIL));
  float barrel = max(drum(p.x - 1.2, radial, 0.16, 0.215), -drum(p.x - 1.34, radial, 0.14, 0.175));
  hit = nearer(hit, vec2(barrel, DARK));
  hit = nearer(hit, vec2(length(p - vec3(1.05, 0.0, 0.0)) - 0.2, LENS));

  hit = nearer(hit, vec2(drum(p.x + 0.98, radial, 0.07, 0.22), DARK));
  float flare = 0.1 + 0.42 * smoothstep(-1.0, -1.45, p.x) * 0.42;
  float bell = max(abs(radial - flare) - 0.016, abs(p.x + 1.22) - 0.18);
  hit = nearer(hit, vec2(bell * 0.8, NOZZLE));

  vec3 ring = p - vec3(0.66, 0.0, 0.0);
  vec2 section = vec2(radial - 0.56, ring.x);
  hit = nearer(hit, vec2(length(max(abs(section) - vec2(0.018, 0.05), 0.0)) - 0.012, DARK));
  hit = nearer(hit, vec2(length(max(abs(section - vec2(-0.03, 0.0)) - vec2(0.004, 0.022), 0.0)) - 0.006, STRIP));
  vec3 spoke = ring;
  spoke.yz = rotation(uTime * 0.25) * spoke.yz;
  float third = floor(atan(spoke.z, spoke.y) / (PI * 2.0 / 3.0) + 0.5) * PI * 2.0 / 3.0;
  spoke.yz = rotation(third) * spoke.yz;
  hit = nearer(hit, vec2(rod(spoke, vec3(0.0, 0.26, 0.0), vec3(0.0, 0.55, 0.0), 0.014), DARK));

  vec3 wing = toWing(p);
  vec3 mirrored = vec3(wing.x, abs(wing.y), wing.z);
  hit = nearer(hit, vec2(rod(mirrored, vec3(0.0, 0.3, 0.0), vec3(0.0, 1.88, 0.0), 0.026), DARK));
  vec3 panel = mirrored - vec3(0.0, 0.92, 0.0);
  panel.y -= 0.66 * clamp(floor(panel.y / 0.66 + 0.5), 0.0, 1.0);
  hit = nearer(hit, vec2(box(panel, vec3(0.52, 0.31, 0.014), 0.008), SOLAR));

  hit = nearer(hit, vec2(rod(p, vec3(0.8, 0.3, 0.1), vec3(0.98, 0.72, 0.22), 0.018), DARK));
  vec3 dish = p - vec3(1.0, 0.8, 0.26);
  dish.yz = rotation(-0.5) * dish.yz;
  dish.xz = rotation(0.45) * dish.xz;
  float bowl = dish.z - dot(dish.xy, dish.xy) * 0.9;
  float dishRadius = length(dish.xy);
  hit = nearer(hit, vec2(max(abs(bowl) * 0.72 - 0.01, dishRadius - 0.27), DISH));
  hit = nearer(hit, vec2(rod(dish, vec3(0.0), vec3(0.0, 0.0, 0.2), 0.009), DARK));
  hit = nearer(hit, vec2(length(dish - vec3(0.0, 0.0, 0.21)) - 0.026, BEACON));

  hit = nearer(hit, vec2(rod(p, vec3(-0.72, -0.3, 0.2), vec3(-1.08, -0.86, 0.3), 0.01), DARK));
  hit = nearer(hit, vec2(length(p - vec3(-1.09, -0.88, 0.3)) - 0.026, BEACON));
  hit = nearer(hit, vec2(box(p - vec3(0.32, -0.38, 0.05), vec3(0.16, 0.07, 0.14), 0.02), FOIL));
  hit = nearer(hit, vec2(box(p - vec3(-0.55, 0.36, -0.08), vec3(0.12, 0.05, 0.12), 0.02), DARK));
  return hit;
}

vec3 normalAt(vec3 p, float width) {
  vec2 e = vec2(1.0, -1.0) * max(width, 0.0012);
  return normalize(e.xyy * scene(p + e.xyy).x + e.yyx * scene(p + e.yyx).x
    + e.yxy * scene(p + e.yxy).x + e.xxx * scene(p + e.xxx).x);
}

float ambientAccess(vec3 p, vec3 n) {
  float near = scene(p + n * 0.05).x / 0.05;
  float far = scene(p + n * 0.18).x / 0.18;
  return clamp(0.15 + 0.4 * near + 0.45 * far, 0.0, 1.0);
}

float sunReach(vec3 p, vec3 sun) {
  float open = 1.0;
  float t = 0.03;
  for (int i = 0; i < 14; i++) {
    float d = scene(p + sun * t).x;
    open = min(open, 14.0 * d / t);
    t += clamp(d, 0.03, 0.25);
    if (open < 0.01 || t > 2.4) break;
  }
  return clamp(open, 0.0, 1.0);
}

vec3 surroundings(vec3 direction, vec3 sun, vec3 planet, float gloss) {
  float ground = smoothstep(0.55 - 0.3 * gloss, 0.8, dot(direction, planet));
  float limb = exp(-pow((dot(direction, planet) - 0.6) * 7.0, 2.0));
  float disc = pow(max(dot(direction, sun), 0.0), mix(24.0, 420.0, gloss));
  float studio = smoothstep(0.2, 0.9, direction.z) * 0.1 + smoothstep(0.55, 0.95, direction.y) * 0.16;
  return vec3(0.012, 0.016, 0.024) + vec3(0.7, 0.8, 1.0) * studio
    + uAccent * (ground * 0.1 + limb * 0.42)
    + vec3(1.0, 0.95, 0.88) * disc * mix(1.2, 9.0, gloss) * uSunlight;
}

float line(float coordinate, float width, float pixel) {
  float d = abs(fract(coordinate) - 0.5);
  return 1.0 - smoothstep(width, width + max(pixel, 0.004), 0.5 - d);
}

struct Material {
  vec3 albedo;
  float metal;
  float gloss;
  vec3 emission;
};

Material hull(vec3 p, vec3 n, float pixel) {
  Material m = Material(vec3(0.60, 0.63, 0.68), 0.55, 0.5, vec3(0.0));
  vec2 plate = abs(n.z) > 0.6 ? p.xy : p.xz;
  vec2 grid = vec2(plate.x * 2.2 + 0.18, plate.y * 3.0 + 0.5);
  float seam = max(line(grid.x, 0.018, pixel * 2.2), line(grid.y, 0.018, pixel * 3.0));
  m.albedo *= 0.86 + 0.18 * hash(floor(grid) + 3.0);
  if (abs(n.z) > 0.8) {
    vec2 brand = vec2((p.x * sign(n.z) + 0.2) / 1.26 + 0.5, p.y / 0.315 + 0.5);
    vec2 inset = abs(brand - 0.5);
    float plaque = 1.0 - smoothstep(0.53, 0.545, max(inset.x, inset.y * 0.92));
    m.albedo = mix(m.albedo, vec3(0.012, 0.016, 0.024), plaque);
    m.metal = mix(m.metal, 0.1, plaque);
    m.gloss = mix(m.gloss, 0.85, plaque);
    seam *= 1.0 - plaque;
    if (inset.x < 0.5 && inset.y < 0.5) {
      float level = log2(max(pixel / 1.26 * 1024.0, 1.0)) - 0.6;
      vec2 mark = textureLod(uBrand, brand, level).rg;
      m.emission = vec3(0.86, 0.93, 1.0) * mark.r * 1.5 + mix(uAccent, vec3(1.0), 0.15) * mark.g * 3.0;
    }
  }
  float porthole = 0.0;
  if (abs(n.y) > 0.8) {
    vec2 light = vec2(fract(p.x * 5.0) - 0.5, (p.z - 0.05) * 5.0);
    porthole = (1.0 - smoothstep(0.16, 0.22, length(light))) * step(abs(p.x), 0.8);
  }
  m.albedo *= 1.0 - 0.75 * seam;
  m.emission += mix(uAccent, vec3(1.0), 0.5) * porthole * 1.2;
  return m;
}

Material solar(vec3 p, float pixel) {
  vec3 wing = toWing(p);
  vec2 cell = vec2(wing.x + 0.52, abs(wing.y) - 0.61) * vec2(9.6, 9.7);
  float wire = max(line(cell.x, 0.03, pixel * 9.6), line(cell.y, 0.03, pixel * 9.7));
  float finger = line(cell.x * 5.0, 0.05, pixel * 48.0) * 0.35 * smoothstep(0.03, 0.01, pixel);
  float tone = hash(floor(cell) + step(0.0, wing.y) * 31.0);
  vec2 local = abs(vec2(wing.x, abs(abs(wing.y) - 1.25) - 0.33));
  float frame = step(0.495, local.x) + step(0.285, local.y);
  vec3 silicon = mix(vec3(0.008, 0.022, 0.075), vec3(0.02, 0.07, 0.2), tone);
  Material m = Material(mix(silicon, vec3(0.24, 0.28, 0.34), max(wire, finger)), 0.35, 0.82, vec3(0.0));
  float charge = smoothstep(0.88, 1.0, sin(cell.y * 0.45 - uTime * 1.8));
  m.emission = uAccent * wire * (0.05 + charge * 0.5);
  if (frame > 0.0) m = Material(vec3(0.55, 0.58, 0.62), 0.8, 0.5, vec3(0.0));
  return m;
}

Material materialAt(vec3 p, vec3 n, float kind, float pixel) {
  if (kind == HULL) return hull(p, n, pixel);
  if (kind == SOLAR) return solar(p, pixel);
  if (kind == FOIL) return Material(vec3(0.95, 0.62, 0.24), 0.95, 0.62, vec3(0.0));
  if (kind == LENS) return Material(vec3(0.02, 0.05, 0.12), 0.2, 1.0, uAccent * 0.35);
  if (kind == STRIP) {
    float chase = 0.6 + 0.4 * sin(atan(p.z, p.y) * 3.0 - uTime * 1.6);
    return Material(vec3(0.0), 0.0, 0.0, mix(uAccent, vec3(1.0), 0.3) * 3.2 * chase);
  }
  if (kind == NOZZLE) {
    float inside = smoothstep(-1.02, -1.3, p.x) * step(dot(n.yz, p.yz), 0.0);
    return Material(vec3(0.22, 0.23, 0.25), 0.9, 0.55, mix(uAccent, vec3(1.0), 0.12) * inside * 0.9 * uThrust);
  }
  if (kind == DISH) return Material(vec3(0.82, 0.84, 0.88), 0.25, 0.45, vec3(0.0));
  if (kind == BEACON) {
    float blink = pow(max(sin(uTime * 2.4 + p.x * 2.0), 0.0), 12.0);
    return Material(vec3(0.1), 0.0, 0.3, mix(uAccent, vec3(1.0), 0.4) * (0.6 + 6.0 * blink));
  }
  return Material(vec3(0.07, 0.075, 0.085), 0.7, 0.5, vec3(0.0));
}

vec3 crinkled(vec3 n, vec3 p) {
  vec3 q = floor(p * 26.0);
  vec3 fold = vec3(hash(q.xy + q.z), hash(q.yz + q.x + 7.0), hash(q.zx + q.y + 13.0)) - 0.5;
  return normalize(n + fold * 0.55);
}

vec3 shade(vec3 p, vec3 eye, float kind, float pixel) {
  vec3 sun = uLight * uAttitude;
  vec3 planet = normalize(-uPosition) * uAttitude;
  vec3 n = normalAt(p, pixel * 0.5);
  if (kind == FOIL) n = crinkled(n, p);
  Material m = materialAt(p, n, kind, pixel);
  float access = ambientAccess(p, n);
  float lit = max(dot(n, sun), 0.0);
  if (lit > 0.0) lit *= sunReach(p + n * 0.01, sun);
  lit *= uSunlight;
  vec3 base = mix(vec3(0.04), m.albedo, m.metal);
  float fresnel = pow(1.0 - max(dot(n, eye), 0.0), 5.0);
  vec3 mirror = surroundings(reflect(-eye, n), sun, planet, m.gloss);
  vec3 diffuse = m.albedo * (1.0 - 0.8 * m.metal);
  vec3 planetshine = uAccent * (0.10 + 0.32 * max(dot(n, planet), 0.0));
  vec3 fill = vec3(0.05, 0.06, 0.08) * (0.6 + 0.4 * n.y) + planetshine;
  vec3 color = diffuse * (vec3(1.0, 0.96, 0.9) * lit * 2.3 + fill * access);
  color += mix(base, vec3(1.0), fresnel * m.gloss) * mirror * access * mix(0.5, 1.5, m.metal);
  color += base * vec3(1.0, 0.96, 0.9) * lit * pow(max(dot(n, normalize(sun + eye)), 0.0), mix(12.0, 160.0, m.gloss)) * 2.2;
  return color + m.emission;
}

vec3 exhaust(vec3 origin, vec3 ray, float stop) {
  float flow = 0.0;
  float along = dot(vec3(-1.62, 0.0, 0.0) - origin, ray);
  for (int i = 0; i < 9; i++) {
    float t = along + (float(i) - 4.0) * 0.07;
    if (t > stop) break;
    vec3 p = origin + ray * t;
    float back = -1.3 - p.x;
    if (back < 0.0) continue;
    float core = exp(-dot(p.yz, p.yz) * mix(130.0, 46.0, clamp(back * 1.4, 0.0, 1.0)));
    float shock = 0.75 + 0.25 * sin(back * 34.0 - uTime * 9.0);
    flow += core * exp(-back * 4.2) * shock * smoothstep(0.72, 0.4, back);
  }
  return mix(uAccent, vec3(1.0), clamp(flow * 0.35, 0.0, 0.7)) * flow * 0.9 * uThrust;
}

void main() {
  vec2 disc = (gl_FragCoord.xy - uCenter) / uRadius;
  vec3 view = rayThrough(disc);
  vec3 eye = vec3(0.0, 0.0, CAMERA);
  float approach = -dot(eye, view);
  float depth = 1.0 - (CAMERA * CAMERA - approach * approach);
  float horizon = depth > 0.0 ? approach - sqrt(depth) : 1e4;

  vec3 origin = (eye - uPosition) * uAttitude / uScale;
  vec3 ray = view * uAttitude;
  float middle = -dot(origin, ray);
  float bound = REACH * REACH - (dot(origin, origin) - middle * middle);
  if (bound <= 0.0) discard;
  float t = middle - sqrt(bound);
  float end = min(middle + sqrt(bound), horizon / uScale);
  if (t > end) discard;

  float cone = discScale() / uRadius;
  float kind = 0.0;
  float closest = 1e3;
  float grazeAt = t;
  float grazeKind = 0.0;
  for (int i = 0; i < STEPS && t < end; i++) {
    vec2 hit = scene(origin + ray * t);
    float pixel = cone * t;
    if (hit.x < pixel * 0.25) {
      kind = hit.y;
      break;
    }
    if (hit.x / pixel < closest) {
      closest = hit.x / pixel;
      grazeAt = t;
      grazeKind = hit.y;
    }
    t += hit.x;
  }

  float cover = kind > 0.0 ? 1.0 : clamp(1.0 - closest, 0.0, 1.0);
  float surface = kind > 0.0 ? t : grazeAt;
  vec3 color = vec3(0.0);
  if (cover > 0.0) {
    color = shade(origin + ray * surface, -ray, kind > 0.0 ? kind : grazeKind, cone * surface);
  }
  vec3 plume = develop(exhaust(origin, ray, kind > 0.0 ? t : end) * uBrightness);
  vec3 mapped = develop(color * uBrightness) * cover + plume;
  float alpha = clamp(max(cover, max(plume.r, max(plume.g, plume.b))), 0.0, 1.0);
  outColor = vec4(min(mapped, vec3(1.0)), alpha);
}`,
};
