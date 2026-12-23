import { createRandom } from '../board/random';
import { MAX_BEACONS } from '../story/beacon-memory';
import { angleBetween, dot, headingToward, type Vec3 } from './sphere';
import { CELL, type Terrain } from './terrain';
import { createWalker, isDrawnTo, type Visitor, type Walker, walk } from './walkers';

export interface Garden {
  position: Vec3;
  ripeness: number;
}

export interface Beacon {
  position: Vec3;
  litAt: number;
}

export interface Ripple {
  position: Vec3;
  startedAt: number;
  lifespan: number;
  reach: number;
}

export interface Settlement {
  gardens: Garden[];
  harvest: number;
  energy: number;
  builtAt: number;
}

export interface Civilization {
  readonly terrain: Terrain;
  readonly walkers: Walker[];
  readonly settlements: Settlement[];
  readonly beacons: Beacon[];
  ripples: Ripple[];
  seconds: number;
}

const POPULATION_SEED = 137;
const WALKERS_PER_COLONY = 5;
const HOMES_BEGIN = 6;
const FOUNDING_SECONDS = 6;
const ARRIVAL = 2 * CELL;
const RIPE_ENOUGH = 0.45;
const HARVESTED = 0.4;
const RIPENING_PER_SECOND = 0.05;
const CONSUMPTION_PER_SECOND = 0.035;
const ENERGY_PER_HARVEST = 0.3;
const SETTLED_HARVEST = 10;
const GREETING_DISTANCE = 3.2 * CELL;
const GREETING_SECONDS = 1.3;
const SOLITUDE_SECONDS = 9;
const CALL_RIPPLE = { lifespan: 3.2, reach: 0.75 };

interface Heritage {
  beacons: readonly Vec3[];
  settledFor: number;
}

export function foundCivilization(
  terrain: Terrain,
  { beacons, settledFor }: Heritage = { beacons: [], settledFor: 0 }
): Civilization {
  const random = createRandom(POPULATION_SEED);
  const isSettled = settledFor > 0;
  const walkers = terrain.colonies.flatMap(({ gardens }, colony) =>
    Array.from({ length: WALKERS_PER_COLONY }, () => {
      const walker = createWalker(colony, terrain, random);
      if (!isSettled) return walker;
      return { ...walker, position: gardens[walker.garden] ?? walker.position, bornAt: 0 };
    })
  );
  return {
    terrain,
    walkers,
    settlements: terrain.colonies.map(({ gardens }) => ({
      gardens: gardens.map((position) => ({ position, ripeness: 0.4 + random() * 0.6 })),
      harvest: isSettled ? SETTLED_HARVEST : 0,
      energy: isSettled ? 1 : 0,
      builtAt: isSettled ? 0 : HOMES_BEGIN + random() * FOUNDING_SECONDS,
    })),
    beacons: beacons.map((position) => ({ position, litAt: 0 })),
    ripples: [],
    seconds: settledFor,
  };
}

function ripestGarden({ gardens }: Settlement, except: number): number {
  let ripest = except;
  let ripeness = -1;
  for (const [index, garden] of gardens.entries()) {
    if (index === except || garden.ripeness <= ripeness) continue;
    ripest = index;
    ripeness = garden.ripeness;
  }
  return ripest;
}

function storeHarvest(walker: Walker, settlement: Settlement): void {
  walker.isCarrying = false;
  walker.garden = ripestGarden(settlement, walker.garden);
  settlement.harvest += 1;
  settlement.energy = Math.min(1, settlement.energy + ENERGY_PER_HARVEST);
}

function pursueErrand(civilization: Civilization, walker: Walker, settlement: Settlement): Vec3 {
  const door = civilization.terrain.colonies[walker.colony]?.door ?? walker.position;
  const garden = settlement.gardens[walker.garden];
  if (walker.isCarrying || !garden) {
    if (walker.isCarrying && angleBetween(walker.position, door) < ARRIVAL) {
      storeHarvest(walker, settlement);
    }
    return door;
  }
  if (angleBetween(walker.position, garden.position) < ARRIVAL) {
    if (garden.ripeness > RIPE_ENOUGH) {
      garden.ripeness -= HARVESTED;
      walker.isCarrying = true;
    } else {
      walker.garden = ripestGarden(settlement, walker.garden);
    }
  }
  return garden.position;
}

function greet(civilization: Civilization, a: Walker, b: Walker): void {
  const { seconds } = civilization;
  for (const [walker, other] of [
    [a, b],
    [b, a],
  ] as const) {
    walker.heading = headingToward(walker.position, other.position);
    walker.greetingUntil = seconds + GREETING_SECONDS;
    walker.sociableAt = seconds + GREETING_SECONDS + SOLITUDE_SECONDS * (1.5 - walker.curiosity);
  }
  [a.isCarrying, b.isCarrying] = [b.isCarrying, a.isCarrying];
}

function meetNeighbours(civilization: Civilization, visitor: Visitor | null): void {
  const { walkers, seconds } = civilization;
  const nearEnough = Math.cos(GREETING_DISTANCE);
  const sociable = walkers.filter(
    (walker) =>
      walker.bornAt < seconds && walker.sociableAt < seconds && !isDrawnTo(walker, visitor)
  );
  for (const [index, walker] of sociable.entries()) {
    for (let next = index + 1; next < sociable.length; next++) {
      const other = sociable[next];
      if (!other || other.colony === walker.colony || other.sociableAt > seconds) continue;
      if (walker.sociableAt > seconds) break;
      if (dot(walker.position, other.position) > nearEnough) greet(civilization, walker, other);
    }
  }
}

export function lightBeacon({ beacons, seconds }: Civilization, position: Vec3): void {
  beacons.push({ position, litAt: seconds });
  if (beacons.length > MAX_BEACONS) beacons.shift();
}

export function callOut(civilization: Civilization, position: Vec3): void {
  civilization.ripples.push({ position, startedAt: civilization.seconds, ...CALL_RIPPLE });
}

export function advance(
  civilization: Civilization,
  seconds: number,
  visitor: Visitor | null = null
): void {
  civilization.seconds += seconds;
  const now = civilization.seconds;
  const { walkers, settlements, terrain } = civilization;
  for (const settlement of settlements) {
    settlement.energy = Math.max(0, settlement.energy - CONSUMPTION_PER_SECOND * seconds);
    for (const garden of settlement.gardens) {
      garden.ripeness = Math.min(1, garden.ripeness + RIPENING_PER_SECOND * seconds);
    }
  }
  const present = walkers.filter(({ bornAt }) => bornAt < now);
  for (const walker of present) {
    const settlement = settlements[walker.colony];
    if (!settlement || walker.greetingUntil > now) continue;
    const destination = pursueErrand(civilization, walker, settlement);
    walk(walker, { destination, neighbours: present, terrain, visitor }, seconds);
  }
  meetNeighbours(civilization, visitor);
  civilization.ripples = civilization.ripples.filter(
    ({ startedAt, lifespan }) => now - startedAt < lifespan
  );
}
