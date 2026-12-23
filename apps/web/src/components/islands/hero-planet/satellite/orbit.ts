import { blend, cross, dot, normalize, type Vec3 } from '../life/sphere';

export const SATELLITE_SCALE = 0.085;
export const SATELLITE_REACH = 2.08;
export const ASCENT_SECONDS = 7;

const PERIGEE = 1.19;
const APOGEE = 1.3;
const PERIOD_SECONDS = 84;
const SEMI_MAJOR_AXIS = (PERIGEE + APOGEE) / 2;
const ECCENTRICITY = (APOGEE - PERIGEE) / (APOGEE + PERIGEE);
const MEAN_MOTION = (Math.PI * 2) / PERIOD_SECONDS;
export const GRAVITY = MEAN_MOTION ** 2 * SEMI_MAJOR_AXIS ** 3;
const SEMI_LATUS_RECTUM = SEMI_MAJOR_AXIS * (1 - ECCENTRICITY ** 2);
const ANGULAR_MOMENTUM = Math.sqrt(GRAVITY * SEMI_LATUS_RECTUM);
const INSERTION_ANOMALY = Math.PI - 1.15;
const KEPLER_ITERATIONS = 5;

const LAUNCH_PAD = 1.01;
const ASSEMBLY_SECONDS = 1;
const ENGINE_CUTOFF_SECONDS = 0.5;
const INCLINATION = 0.68;
const PLANE_LEAN = 0.24;
const ROLL_BIAS = 0.25;
const VELOCITY_STEP_SECONDS = 0.05;
const PENUMBRA = 0.1;

const LIMB_AXIS: Vec3 = [Math.cos(INCLINATION), Math.sin(INCLINATION), 0];
const APOGEE_AXIS: Vec3 = [
  -Math.sin(INCLINATION) * Math.sin(PLANE_LEAN),
  Math.cos(INCLINATION) * Math.sin(PLANE_LEAN),
  Math.cos(PLANE_LEAN),
];
const ORBIT_NORMAL: Vec3 = cross(APOGEE_AXIS, LIMB_AXIS);

export interface SatellitePose {
  position: Vec3;
  scale: number;
  attitude: Float32Array;
  sunlight: number;
  thrust: number;
}

interface PolarPosition {
  radius: number;
  anomaly: number;
}

function smoothstep(from: number, to: number, value: number): number {
  const progress = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return progress * progress * (3 - 2 * progress);
}

function radiusAt(anomaly: number): number {
  return SEMI_LATUS_RECTUM / (1 + ECCENTRICITY * Math.cos(anomaly));
}

function meanAnomalyAt(anomaly: number): number {
  const eccentric =
    2 *
    Math.atan2(
      Math.sqrt(1 - ECCENTRICITY) * Math.sin(anomaly / 2),
      Math.sqrt(1 + ECCENTRICITY) * Math.cos(anomaly / 2)
    );
  return eccentric - ECCENTRICITY * Math.sin(eccentric);
}

function coast(seconds: number): PolarPosition {
  const mean = meanAnomalyAt(INSERTION_ANOMALY) + MEAN_MOTION * seconds;
  let eccentric = mean;
  for (let step = 0; step < KEPLER_ITERATIONS; step++) {
    const excess = eccentric - ECCENTRICITY * Math.sin(eccentric) - mean;
    eccentric -= excess / (1 - ECCENTRICITY * Math.cos(eccentric));
  }
  const anomaly =
    2 *
    Math.atan2(
      Math.sqrt(1 + ECCENTRICITY) * Math.sin(eccentric / 2),
      Math.sqrt(1 - ECCENTRICITY) * Math.cos(eccentric / 2)
    );
  return { anomaly, radius: radiusAt(anomaly) };
}

function ascend(seconds: number): PolarPosition {
  const progress = seconds / ASCENT_SECONDS;
  const insertionRadius = radiusAt(INSERTION_ANOMALY);
  const climbRate =
    (GRAVITY / ANGULAR_MOMENTUM) * ECCENTRICITY * Math.sin(INSERTION_ANOMALY) * ASCENT_SECONDS;
  const angularRate = ANGULAR_MOMENTUM / insertionRadius ** 2;
  const ease = progress * progress * (3 - 2 * progress);
  return {
    radius:
      LAUNCH_PAD +
      (insertionRadius - LAUNCH_PAD) * ease +
      climbRate * progress * progress * (progress - 1),
    anomaly: INSERTION_ANOMALY - (angularRate * ASCENT_SECONDS * (1 - progress ** 3)) / 3,
  };
}

export function orbitPosition(seconds: number): Vec3 {
  const { radius, anomaly } =
    seconds < ASCENT_SECONDS ? ascend(Math.max(0, seconds)) : coast(seconds - ASCENT_SECONDS);
  const towardApogee = -Math.cos(anomaly) * radius;
  const alongLimb = -Math.sin(anomaly) * radius;
  return [
    APOGEE_AXIS[0] * towardApogee + LIMB_AXIS[0] * alongLimb,
    APOGEE_AXIS[1] * towardApogee + LIMB_AXIS[1] * alongLimb,
    APOGEE_AXIS[2] * towardApogee + LIMB_AXIS[2] * alongLimb,
  ];
}

export function sunlightAt(position: Vec3, light: Vec3): number {
  const sunward = dot(position, light);
  if (sunward >= 0) return 1;
  const axisDistance = Math.sqrt(Math.max(0, dot(position, position) - sunward * sunward));
  return smoothstep(1 - PENUMBRA, 1 + PENUMBRA, axisDistance);
}

function attitudeAt(seconds: number, position: Vec3): Float32Array {
  const ahead = orbitPosition(seconds + VELOCITY_STEP_SECONDS);
  const prograde = normalize(blend(ahead, position, -1));
  const zenith = cross(prograde, ORBIT_NORMAL);
  const face = normalize(blend(zenith, ORBIT_NORMAL, -ROLL_BIAS));
  return new Float32Array([...prograde, ...cross(face, prograde), ...face]);
}

export function satellitePose(seconds: number, light: Vec3): SatellitePose {
  const position = orbitPosition(seconds);
  return {
    position,
    scale: SATELLITE_SCALE * smoothstep(-0.2, ASSEMBLY_SECONDS, seconds),
    attitude: attitudeAt(seconds, position),
    sunlight: sunlightAt(position, light),
    thrust: 1 - smoothstep(ASCENT_SECONDS - ENGINE_CUTOFF_SECONDS, ASCENT_SECONDS, seconds),
  };
}
