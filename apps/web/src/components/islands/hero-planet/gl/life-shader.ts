import { LifeKind } from '../life/life-instances';
import { DOOR_HEIGHT, HOME_RADIUS, PERSON, STOREY } from '../life/scale';
import { OPTICS } from './optics';
import type { ProgramSource } from './program';

export const LIFE_UNIFORMS = [
  'uViewport',
  'uCenter',
  'uRadius',
  'uSpin',
  'uLight',
  'uAccent',
  'uTime',
  'uBrightness',
] as const;

const STANDING = `
flat VARYING vec3 vUp;
flat VARYING vec3 vForward;
vec2 projected(vec3 offset, vec3 up) { return offset.xy + offset.z * up.xy / (CAMERA - up.z); }
`;

export const LIFE_PROGRAM: ProgramSource = {
  vertex: `#version 300 es
precision highp float;
layout(location = 0) in vec4 aPlace;
layout(location = 1) in vec4 aPose;
layout(location = 2) in vec3 aState;
uniform vec2 uViewport;
uniform vec2 uCenter;
uniform float uRadius;
uniform mat3 uSpin;
out vec2 vLocal;
out float vSeen;
flat out int vKind;
flat out vec3 vState;
${OPTICS}
${STANDING.replaceAll('VARYING', 'out')}
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  vec3 up = aPlace.xyz * uSpin;
  vec3 forward = aPose.xyz * uSpin;
  vec3 right = cross(forward, up);
  float facing = dot(up, normalize(vec3(0.0, 0.0, CAMERA) - up));
  vKind = int(aPose.w + 0.5);
  vState = aState;
  vUp = up;
  vForward = forward;
  vec2 disc;
  if (vKind == ${LifeKind.ripple}) {
    vec3 point = normalize(up + (right * corner.x + forward * corner.y) * aPlace.w);
    vLocal = corner;
    disc = toDisc(point);
    vSeen = smoothstep(0.04, 0.55, dot(point, normalize(vec3(0.0, 0.0, CAMERA) - point)));
  } else {
    float height = aState.z + (vKind == ${LifeKind.dwelling} ? 1.0 : 0.0);
    float margin = vKind == ${LifeKind.dwelling} ? 2.3 : 1.15;
    vLocal = projected(up * height * 0.5, up) + corner * (margin + height * 0.5);
    disc = toDisc(up) + vLocal * aPlace.w / (CAMERA - up.z) / discScale();
    vSeen = smoothstep(0.0, 0.04, facing);
  }
  vec2 pixel = uCenter + disc * uRadius;
  gl_Position = vec4(pixel / uViewport * 2.0 - 1.0, 0.0, 1.0);
}`,
  fragment: `#version 300 es
precision highp float;
in vec2 vLocal;
in float vSeen;
flat in int vKind;
flat in vec3 vState;
uniform vec3 uLight;
uniform vec3 uAccent;
uniform float uTime;
uniform float uBrightness;
out vec4 outColor;
${OPTICS}
${STANDING.replaceAll('VARYING', 'in')}
const float PI = 3.14159265;
const vec3 HEARTH = vec3(1.0, 0.56, 0.22);
const vec3 HARVEST = vec3(0.08, 0.9, 0.72);
const vec3 SHELL = vec3(0.52, 0.56, 0.62);

struct Being {
  vec3 body;
  float cover;
  vec3 glow;
};

float softness;

float fill(float d) { return clamp(0.5 - d / softness, 0.0, 1.0); }

float segment(vec2 p, vec2 a, vec2 b) {
  vec2 span = b - a;
  return length(p - a - span * clamp(dot(p - a, span) / dot(span, span), 0.0, 1.0));
}

float roundBox(vec2 p, vec2 halfSize, float radius) {
  vec2 q = abs(p) - halfSize + radius;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
}

struct Relief {
  vec3 normal;
  float distance;
};

Relief ball(vec2 p, vec2 center, float radius) {
  vec2 offset = (p - center) / radius;
  vec2 facing = offset / max(length(offset), 1.0);
  return Relief(vec3(facing, sqrt(max(1.0 - dot(facing, facing), 0.0))), length(p - center) - radius);
}

Relief taper(vec2 p, vec2 a, vec2 b, float narrow, float wide) {
  vec2 span = b - a;
  float along = clamp(dot(p - a, span) / max(dot(span, span), 0.0001), 0.0, 1.0);
  Relief stem = ball(p, a + span * along, mix(narrow, wide, pow(along, 0.8)));
  Relief crown = ball(p, b, wide);
  if (crown.distance < stem.distance) return crown;
  return stem;
}

vec3 ceramic(vec3 normal, float day, float night) {
  float sun = max(dot(normal, uLight), 0.0) * day;
  float gloss = pow(max(dot(normal, normalize(uLight + vec3(0.0, 0.0, 1.0))), 0.0), 40.0) * day;
  float edge = pow(1.0 - normal.z, 3.0);
  return vec3(0.82, 0.86, 0.92) * (sun * 1.25 + 0.10 + 0.14 * normal.z * night)
    + gloss * 0.7 + uAccent * edge * mix(0.35, 0.8, night);
}

void layer(inout Being being, float cover, vec3 body, vec3 glow) {
  being.body = mix(being.body, body, cover);
  being.glow = mix(being.glow, glow, cover);
  being.cover = max(being.cover, cover);
}

Being walker(vec2 p, float day, float night) {
  float stride = vState.x;
  bool isGreeting = vState.y > 1.5;
  bool isCarrying = mod(vState.y, 2.0) > 0.5;
  vec3 right = cross(vForward, vUp);
  float hover = 0.05 * sin(uTime * 2.1 + stride * 0.2);
  vec3 lift = vUp * hover + vForward * 0.1;
  vec3 light = mix(uAccent, vec3(1.0), 0.35);

  Being being;
  being.cover = 0.0;
  being.body = vec3(0.0);
  vec2 below = p - projected(vUp * 0.1, vUp);
  being.glow = uAccent * exp(-dot(below, below) * 9.0) * mix(0.15, 0.4, night);

  for (float side = -1.0; side < 2.0; side += 2.0) {
    float swing = sin(stride * 0.5) * 0.12 * side;
    vec3 hand = vUp * 0.62 + right * side * 0.62 + vForward * swing;
    if (isCarrying) hand = vUp * 0.98 + right * side * 0.3 + vForward * 0.55;
    if (isGreeting && side > 0.0) hand = vUp * (1.95 + 0.08 * sin(uTime * 9.0)) + right * 0.78;
    Relief arm = taper(p, projected(hand + lift, vUp), projected(vUp * 1.24 + right * side * 0.52 + lift, vUp), 0.075, 0.12);
    layer(being, fill(arm.distance), ceramic(arm.normal, day, night) * 0.8, vec3(0.0));
  }

  Relief torso = taper(p, projected(vUp * 0.28, vUp), projected(vUp * 1.22 + lift, vUp), 0.1, 0.42);
  float emblem = smoothstep(0.93, 0.97, dot(torso.normal, normalize(vForward + vUp * 0.5)));
  float belt = smoothstep(0.1, 0.03, abs(dot(torso.normal, vUp) - 0.12)) * smoothstep(0.05, 0.3, torso.normal.z);
  layer(being, fill(torso.distance), ceramic(torso.normal, day, night) * (1.0 - 0.7 * belt), HEARTH * emblem * 2.2 + light * belt * 0.5);

  Relief head = ball(p, projected(vUp * 1.92 + lift * 1.5, vUp), 0.36);
  vec3 gaze = normalize(vForward + vUp * 0.8);
  vec2 face = vec2(dot(head.normal, right), dot(head.normal, cross(right, gaze)));
  float visor = smoothstep(1.06, 0.9, length(face / vec2(0.8, 0.52))) * step(0.0, dot(head.normal, gaze));
  vec2 eye = vec2(abs(face.x) - 0.32, face.y);
  float eyes = exp(-dot(eye * vec2(1.0, 1.5), eye * vec2(1.0, 1.5)) * 70.0) * visor;
  vec3 helmet = mix(ceramic(head.normal, day, night), vec3(0.008, 0.012, 0.02), visor);
  float neck = 1.0 - 0.7 * smoothstep(0.12, 0.0, abs(head.distance)) * fill(torso.distance);
  being.body *= neck;
  layer(being, fill(head.distance), helmet, light * eyes * (isGreeting ? 3.4 : 2.4));

  if (isCarrying) {
    vec2 cargo = p - projected(vUp * 1.12 + vForward * 0.82 + lift, vUp);
    float turn = uTime * 0.9 + stride * 0.1;
    cargo *= mat2(cos(turn), -sin(turn), sin(turn), cos(turn));
    float cube = roundBox(cargo, vec2(0.19), 0.03);
    being.glow += HARVEST * (fill(abs(cube) - 0.025) * 1.6 + fill(cube) * 0.35 + exp(-dot(cargo, cargo) * 16.0) * 0.45);
  }
  return being;
}

struct Shell {
  vec3 normal;
  vec3 place;
  float cover;
};

Shell wallOf(vec2 p, float height) {
  vec2 outward = normalize(vUp.xy + vec2(0.0001, 0.0));
  float top = length(projected(vUp * height, vUp));
  float along = dot(p, outward);
  float across = dot(p, vec2(-outward.y, outward.x));
  float bulge = sqrt(max(1.0 - across * across, 0.0));
  float sag = max(vUp.z, 0.05) * bulge;
  vec3 toViewer = normalize(vec3(0.0, 0.0, 1.0) - vUp * vUp.z + vec3(0.0, 0.0, 0.001));
  vec3 normal = normalize(cross(vUp, toViewer) * -across + toViewer * bulge);
  float level = clamp((along + sag) / max(top, 0.001), 0.0, 1.0) * height;
  float cover = fill(abs(across) - 1.0) * fill(-sag - along) * fill(along - top);
  return Shell(normal, normal + vUp * level, cover);
}

Shell domeOf(vec2 p, float height) {
  Relief dome = ball(p, projected(vUp * height, vUp), 1.0);
  float above = dot(dome.normal, vUp);
  return Shell(dome.normal, dome.normal + vUp * height, fill(dome.distance) * smoothstep(-softness, softness, above));
}

const float DOOR = ${((DOOR_HEIGHT * PERSON) / HOME_RADIUS).toFixed(3)};
const float FLOOR = ${STOREY.toFixed(2)};
const float SIDES = 6.0;

void clad(inout Being being, Shell shell, float height, float day, float night) {
  vec3 right = cross(vForward, vUp);
  float level = dot(shell.place, vUp);
  vec2 ground = vec2(dot(shell.place, right), dot(shell.place, vForward));
  float sector = atan(ground.x, ground.y) / (2.0 * PI) * SIDES;
  float side = floor(sector + 0.5);
  float fromTop = height - level;
  float storey = floor(fromTop / FLOOR);
  float energy = vState.y;

  vec2 pane = vec2((sector - side) / SIDES * 2.0 * PI, fromTop - (storey + 0.42) * FLOOR);
  float isWall = step(0.0, fromTop) * step((storey + 0.42) * FLOOR + 0.25, height);
  float isAboveDoor = step(DOOR + 0.1, level);
  float hasWindow = isWall * max(step(0.5, abs(side)), isAboveDoor);
  float opening = roundBox(pane, vec2(0.36, 0.17), 0.08);
  float glass = fill(opening) * hasWindow;
  float frame = fill(opening - 0.05) * hasWindow;
  float tenant = fract(sin(side * 12.99 + storey * 78.23 + vState.x * 3.7) * 43758.5);
  float isLit = smoothstep(tenant - 0.05, tenant + 0.05, energy);

  float entrance = ground.y > 0.0 ? roundBox(vec2(ground.x, level - DOOR * 0.35), vec2(0.27, DOOR * 0.65), 0.26) : 1.0;
  float doorway = fill(entrance);
  float jamb = fill(entrance - 0.08);

  float isRoof = smoothstep(softness, -softness, fromTop);
  float ridge = abs(fract(sector) - 0.5) / SIDES * 2.0 * PI * length(ground);
  float rib = smoothstep(0.03, 0.01, ridge) * isRoof;
  float eave = smoothstep(0.07, 0.04, abs(fromTop));
  float store = length(shell.normal - vUp);
  float gauge = fill(abs(store - 0.36) - 0.05) * isRoof;

  vec3 walls = vec3(0.92, 0.88, 0.82);
  vec3 roofing = mix(vec3(0.16, 0.24, 0.36), uAccent, 0.18);
  vec3 paint = ceramic(shell.normal, day, night) * mix(walls, roofing, isRoof * (1.0 - jamb));
  paint *= 1.0 - 0.4 * max(rib, max(frame, jamb * (1.0 - doorway)));
  paint = mix(paint, ceramic(shell.normal, day, night), eave * (1.0 - jamb));
  paint = mix(paint, vec3(0.012, 0.016, 0.022), max(glass, max(doorway, gauge)));
  vec3 light = HEARTH * (glass * isLit * mix(0.5, 1.5, night) + doorway * mix(0.35, 1.0, night) * (1.0 - 0.5 * level / DOOR));
  float filled = step(fract(sector / SIDES + 0.5), energy);
  layer(being, shell.cover, paint, light + HARVEST * gauge * mix(0.06, 0.9, filled));
}

Being dwelling(vec2 p, float day, float night) {
  float height = vState.z;
  Being being;
  being.cover = 0.0;
  being.body = vec3(0.0);
  vec2 porch = p - projected(vForward * 1.15, vUp);
  being.glow = HEARTH * exp(-dot(porch, porch) * 12.0) * mix(0.03, 0.16, night);
  clad(being, wallOf(p, height), height, day, night);
  clad(being, domeOf(p, height), height, day, night);
  return being;
}

void leaves(inout Being being, vec2 p, vec3 offset, float radius, float day, float night) {
  Relief clump = ball(p, projected(vUp * 1.2 + offset, vUp), radius);
  float sun = max(dot(clump.normal, uLight), 0.0) * day;
  float depth = smoothstep(0.0, -0.12, clump.distance);
  vec3 foliage = vec3(0.03, 0.26, 0.24) * (0.16 + 1.5 * sun + 0.2 * clump.normal.z * night) * mix(0.6, 1.0, depth);
  layer(being, fill(clump.distance), foliage, HARVEST * 0.05 * vState.y);
}

const int FRUITS = 7;

Being garden(vec2 p, float day, float night) {
  float charge = vState.y;
  vec3 right = cross(vForward, vUp);
  Being being;
  being.cover = 0.0;
  being.body = vec3(0.0);
  being.glow = HARVEST * exp(-dot(p, p) * 9.0) * charge * mix(0.02, 0.1, night);
  Relief trunk = taper(p, projected(vUp * 1.0, vUp), vec2(0.0), 0.05, 0.09);
  layer(being, fill(trunk.distance), ceramic(trunk.normal, day, night) * 0.4, vec3(0.0));
  leaves(being, p, right * 0.27 - vUp * 0.12, 0.3, day, night);
  leaves(being, p, -right * 0.25 + vForward * 0.12 - vUp * 0.1, 0.32, day, night);
  leaves(being, p, -vForward * 0.24 - vUp * 0.06, 0.3, day, night);
  leaves(being, p, vUp * 0.16, 0.36, day, night);
  for (int i = 0; i < FRUITS; i++) {
    float turn = float(i) * 2.4 + vState.x * 4.0;
    float rise = 0.75 - float(i) * 0.17;
    vec3 stem = normalize(vUp * rise + (right * cos(turn) + vForward * sin(turn)) * sqrt(max(1.0 - rise * rise, 0.0)));
    vec2 spot = p - projected(vUp * 1.22 + stem * 0.46, vUp);
    float isRipe = smoothstep(float(i) / float(FRUITS), float(i + 1) / float(FRUITS), charge);
    float isFront = smoothstep(-0.1, 0.2, stem.z);
    being.glow += HARVEST * isRipe * isFront * (fill(length(spot) - 0.06) * 1.5 + exp(-dot(spot, spot) * 90.0) * 0.5);
  }
  return being;
}

Being ripple(vec2 p) {
  float r = length(p);
  float age = vState.x;
  float front = age * 0.94;
  float width = 26.0 / (0.5 + age);
  float rings = exp(-pow((r - front) * width, 2.0)) + 0.4 * exp(-pow((r - front * 0.72) * width, 2.0));
  Being being;
  being.cover = 0.0;
  being.body = vec3(0.0);
  being.glow = mix(uAccent, vec3(1.0), 0.35) * rings * pow(1.0 - age, 1.6) * 0.9;
  return being;
}

Being beacon(vec2 p) {
  vec2 tip = projected(vUp * vState.z, vUp);
  float along = clamp(dot(p, tip) / max(dot(tip, tip), 0.0001), 0.0, 1.0);
  vec2 aside = p - tip * along;
  float beam = exp(-dot(aside, aside) * mix(70.0, 26.0, along)) * pow(1.0 - along, 1.3);
  float pulse = 0.85 + 0.15 * sin(vState.x * 4.0 - along * 12.0);
  Being being;
  being.cover = 0.0;
  being.body = vec3(0.0);
  being.glow = mix(uAccent, vec3(1.0), 0.55) * (beam * pulse * 1.3 + exp(-dot(p, p) * 22.0) * 1.8);
  return being;
}

void main() {
  softness = clamp(length(fwidth(vLocal)) * 0.75, 0.004, 0.3);
  float day = smoothstep(-0.02, 0.1, dot(vUp, uLight));
  float night = 1.0 - smoothstep(-0.12, 0.22, dot(vUp, uLight));
  Being being;
  if (vKind == ${LifeKind.walker}) being = walker(vLocal, day, night);
  else if (vKind == ${LifeKind.dwelling}) being = dwelling(vLocal, day, night);
  else if (vKind == ${LifeKind.garden}) being = garden(vLocal, day, night);
  else if (vKind == ${LifeKind.beacon}) being = beacon(vLocal);
  else being = ripple(vLocal);

  float rim = vKind == ${LifeKind.ripple} ? smoothstep(1.0, 0.72, length(vLocal)) : 1.0;
  float girth = vKind == ${LifeKind.dwelling} ? 1.25 : 0.55;
  bool castsShadow = vKind != ${LifeKind.ripple} && vKind != ${LifeKind.beacon};
  float shade = castsShadow
    ? smoothstep(girth + 0.25, girth * 0.5, length(vLocal + uLight.xy * girth * 0.6)) * 0.65 * day
    : 0.0;
  vec3 glow = develop(being.glow * uBrightness) * rim;
  vec3 color = develop(being.body * uBrightness) * being.cover + glow;
  float cover = max(being.cover, shade * (1.0 - being.cover));
  float alpha = clamp(max(cover, max(glow.r, max(glow.g, glow.b))), 0.0, 1.0);
  outColor = vec4(min(color, vec3(1.0)), alpha) * vSeen;
}`,
};
