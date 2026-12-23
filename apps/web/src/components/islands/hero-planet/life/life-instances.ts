import type { Civilization } from './civilization';
import {
  BEACON_HEIGHT,
  HOME_RADIUS,
  HOME_WALL,
  MOST_STOREYS,
  PERSON,
  STOREY,
  TREE_HEIGHT,
} from './scale';
import { facingNorth, type Pose } from './sphere';
import { CELL } from './terrain';

export const LIFE_STRIDE = 11;

export const LifeKind = {
  garden: 0,
  dwelling: 1,
  walker: 2,
  ripple: 3,
  beacon: 4,
} as const;
type LifeKindIndex = (typeof LifeKind)[keyof typeof LifeKind];

const WALKER_HEIGHT = 2.28;
const HARVESTS_PER_STOREY = 7;
const BEACON_RIPPLE_SECONDS = 3.2;
const BEACON_RIPPLE_REACH = 9 * CELL;
const GROWTH_SECONDS = 1.6;

interface Sprite extends Pose {
  kind: LifeKindIndex;
  size: number;
  phase: number;
  glow: number;
  height?: number;
}

function grown(since: number): number {
  const progress = Math.min(1, Math.max(0, since / GROWTH_SECONDS));
  return 1 - (1 - progress) ** 3;
}

function wallHeight(harvest: number): number {
  return HOME_WALL + STOREY * Math.min(MOST_STOREYS - 1, harvest / HARVESTS_PER_STOREY);
}

function* spritesOf(civilization: Civilization): Generator<Sprite> {
  const { terrain, settlements, walkers, ripples, beacons, seconds } = civilization;
  for (const [index, { home }] of terrain.colonies.entries()) {
    const settlement = settlements[index];
    if (!settlement) continue;
    yield {
      kind: LifeKind.dwelling,
      ...home,
      size: HOME_RADIUS * grown(seconds - settlement.builtAt),
      phase: index,
      glow: settlement.energy,
      height: wallHeight(settlement.harvest),
    };
    for (const [order, { position, ripeness }] of settlement.gardens.entries()) {
      yield {
        kind: LifeKind.garden,
        position,
        heading: facingNorth(position),
        size: PERSON * grown(seconds - 1 - order),
        phase: index + order * 0.5,
        glow: ripeness,
        height: TREE_HEIGHT,
      };
    }
  }
  for (const { position, heading, stride, isCarrying, bornAt, greetingUntil } of walkers) {
    yield {
      kind: LifeKind.walker,
      position,
      heading,
      size: (PERSON / WALKER_HEIGHT) * grown(seconds - bornAt),
      phase: stride,
      glow: (isCarrying ? 1 : 0) + (greetingUntil > seconds ? 2 : 0),
      height: WALKER_HEIGHT,
    };
  }
  for (const { position, startedAt, lifespan, reach } of ripples) {
    yield {
      kind: LifeKind.ripple,
      position,
      heading: facingNorth(position),
      size: reach,
      phase: (seconds - startedAt) / lifespan,
      glow: 1,
    };
  }
  for (const { position, litAt } of beacons) {
    const age = seconds - litAt;
    const heading = facingNorth(position);
    yield {
      kind: LifeKind.ripple,
      position,
      heading,
      size: BEACON_RIPPLE_REACH,
      phase: (age / BEACON_RIPPLE_SECONDS) % 1,
      glow: 1,
    };
    yield {
      kind: LifeKind.beacon,
      position,
      heading,
      size: PERSON * grown(age),
      phase: age,
      glow: 1,
      height: BEACON_HEIGHT,
    };
  }
}

function farthestFirst(sprites: Iterable<Sprite>, spin: Float32Array): Sprite[] {
  const [x = 0, y = 0, z = 0] = spin.subarray(6, 9);
  const nearnessOf = ({ kind, position }: Sprite) =>
    kind === LifeKind.ripple ? -2 : position[0] * x + position[1] * y + position[2] * z;
  return Array.from(sprites, (sprite) => ({ sprite, nearness: nearnessOf(sprite) }))
    .filter(({ sprite, nearness }) => sprite.kind === LifeKind.ripple || nearness > 0)
    .sort((a, b) => a.nearness - b.nearness)
    .map(({ sprite }) => sprite);
}

export interface LifeInstances {
  values: Float32Array;
  count: number;
}

export function createLifeInstances(): (
  civilization: Civilization,
  spin: Float32Array
) => LifeInstances {
  let values = new Float32Array(1024 * LIFE_STRIDE);
  return (civilization, spin) => {
    let count = 0;
    for (const sprite of farthestFirst(spritesOf(civilization), spin)) {
      if (sprite.size <= 0) continue;
      if ((count + 1) * LIFE_STRIDE > values.length) {
        const larger = new Float32Array(values.length * 2);
        larger.set(values);
        values = larger;
      }
      const { position, heading, kind, size, phase, glow, height = 0 } = sprite;
      values.set([...position, size, ...heading, kind, phase, glow, height], count * LIFE_STRIDE);
      count += 1;
    }
    return { values, count };
  };
}
