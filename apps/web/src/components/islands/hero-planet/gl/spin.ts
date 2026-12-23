const SPIN_RADIANS_PER_MS = 0.045 / 1000;
const START_ANGLE = 0.5;
const AXIS_TILT = 0.36;

export function spinMatrix(elapsedMs: number): Float32Array {
  const angle = START_ANGLE + elapsedMs * SPIN_RADIANS_PER_MS;
  const sinSpin = Math.sin(angle);
  const cosSpin = Math.cos(angle);
  const sinTilt = Math.sin(AXIS_TILT);
  const cosTilt = Math.cos(AXIS_TILT);
  return new Float32Array([
    cosSpin * cosTilt,
    sinTilt,
    sinSpin * cosTilt,
    -cosSpin * sinTilt,
    cosTilt,
    -sinSpin * sinTilt,
    -sinSpin,
    0,
    cosSpin,
  ]);
}
