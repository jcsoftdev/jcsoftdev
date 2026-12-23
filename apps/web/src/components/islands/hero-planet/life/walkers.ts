import type { Random } from '../board/random';
import { isClearBetween, type Route } from './route';
import {
  alongSurface,
  angleBetween,
  blend,
  cross,
  dot,
  headingToward,
  type Pose,
  travel,
  turned,
  type Vec3,
} from './sphere';
import { CELL, type Terrain } from './terrain';

export interface Walker extends Pose {
  colony: number;
  garden: number;
  isCarrying: boolean;
  speed: number;
  handedness: 1 | -1;
  curiosity: number;
  stride: number;
  bornAt: number;
  greetingUntil: number;
  sociableAt: number;
}

export interface Call {
  gatherAt: Vec3;
  route: Route;
  formation: ReadonlyMap<Walker, Vec3>;
}

export interface Visitor {
  position: Vec3;
  call: Call | null;
}

const SPEED: readonly [number, number] = [4, 6.2];
const FIRST_BIRTH = 2.5;
const EMERGENCE_SECONDS = 6;
const PERSONAL_SPACE = 3 * CELL;
const LOOK_AHEAD = [0.35 * CELL, 0.95 * CELL, 1.6 * CELL];
const TURN_RATE = 5;
const DETOUR_STEP = Math.PI / 8;
const DETOUR_LIMIT = 14;
const CURIOUS_REACH = 0.34;
export const CALLED_REACH = 0.85;
const CURIOSITY_THRESHOLD = 0.3;
const CIRCLE_RADIUS = 3.2 * CELL;
const CALLED_HASTE = 2.4;
const CROWD_SPACE = 2 * CELL;
const SLOWING_DISTANCE = 2.5 * CELL;
const FINAL_APPROACH = 40 * CELL;
const IN_PLACE = 0.35 * CELL;

export function createWalker(colony: number, terrain: Terrain, random: Random): Walker {
  const home = terrain.colonies[colony];
  const position: Vec3 = home?.door ?? [0, 0, 1];
  const wander: Vec3 = [random() - 0.5, random() - 0.5, random() - 0.5];
  return {
    position,
    heading: alongSurface(position, wander),
    colony,
    garden: Math.floor(random() * (home?.gardens.length ?? 1)),
    isCarrying: false,
    speed: (SPEED[0] + random() * (SPEED[1] - SPEED[0])) * CELL,
    handedness: random() < 0.5 ? 1 : -1,
    curiosity: random(),
    stride: random() * Math.PI * 2,
    bornAt: FIRST_BIRTH + random() * EMERGENCE_SECONDS,
    greetingUntil: 0,
    sociableAt: 0,
  };
}

export function hears({ position }: Walker, call: Vec3): boolean {
  return angleBetween(position, call) < CALLED_REACH;
}

export function isDrawnTo(walker: Walker, visitor: Visitor | null): boolean {
  if (!visitor) return false;
  if (visitor.call) return visitor.call.formation.has(walker);
  const isNear = angleBetween(walker.position, visitor.position) < CURIOUS_REACH;
  return isNear && walker.curiosity > CURIOSITY_THRESHOLD;
}

function circleAround(walker: Walker, center: Vec3): Vec3 {
  const inward = headingToward(walker.position, center);
  const orbit = cross(walker.position, inward);
  const error = (angleBetween(walker.position, center) - CIRCLE_RADIUS) / CIRCLE_RADIUS;
  const pull = Math.max(-1, Math.min(1, error * 1.6));
  return alongSurface(walker.position, [
    orbit[0] * walker.handedness * (1 - Math.abs(pull)) + inward[0] * pull,
    orbit[1] * walker.handedness * (1 - Math.abs(pull)) + inward[1] * pull,
    orbit[2] * walker.handedness * (1 - Math.abs(pull)) + inward[2] * pull,
  ]);
}

function keepingDistance(
  walker: Walker,
  wish: Vec3,
  neighbours: readonly Walker[],
  space: number
): Vec3 {
  const closeEnough = Math.cos(space);
  let steered = wish;
  for (const other of neighbours) {
    const closeness = dot(walker.position, other.position);
    if (other === walker || closeness < closeEnough) continue;
    const gap = angleBetween(walker.position, other.position);
    if (gap === 0) continue;
    const away = headingToward(walker.position, other.position);
    steered = blend(steered, away, -(1 - gap / space) * 1.4);
  }
  return steered;
}

function aroundBuildings(walker: Walker, wish: Vec3, terrain: Terrain): Vec3 {
  for (let detour = 0; detour <= DETOUR_LIMIT; detour++) {
    const pose = { position: walker.position, heading: wish };
    const heading = turned(pose, detour * DETOUR_STEP * walker.handedness);
    const isClear = LOOK_AHEAD.every(
      (distance) =>
        !terrain.isBuilt(travel({ position: walker.position, heading }, distance).position)
    );
    if (isClear) return heading;
  }
  return walker.heading;
}

function gather(
  walker: Walker,
  { neighbours, terrain, call }: Surroundings & { call: Call },
  seconds: number
): void {
  const place = call.formation.get(walker) ?? call.gatherAt;
  const gap = angleBetween(walker.position, place);
  if (gap < IN_PLACE) {
    const inward = headingToward(walker.position, call.gatherAt);
    walker.heading = alongSurface(
      walker.position,
      blend(walker.heading, inward, TURN_RATE * seconds)
    );
    return;
  }
  const isClose = gap < FINAL_APPROACH && isClearBetween(terrain, walker.position, place);
  const waypoint = isClose ? place : call.route.headFor(walker.position);
  const wish = headingToward(walker.position, waypoint);
  const course = isClose
    ? wish
    : alongSurface(walker.position, keepingDistance(walker, wish, neighbours, CROWD_SPACE));
  const pace = CALLED_HASTE * Math.max(0.15, Math.min(1, gap / SLOWING_DISTANCE));
  step(walker, { course, pace, terrain }, seconds);
}

interface Step {
  course: Vec3;
  pace: number;
  terrain: Terrain;
}

function step(walker: Walker, { course, pace, terrain }: Step, seconds: number): void {
  const heading = alongSurface(walker.position, blend(walker.heading, course, TURN_RATE * seconds));
  const distance = walker.speed * pace * seconds;
  const next = travel({ position: walker.position, heading }, distance);
  walker.heading = heading;
  if (terrain.isBuilt(next.position)) {
    walker.heading = course;
    return;
  }
  walker.position = next.position;
  walker.heading = next.heading;
  walker.stride += (distance / CELL) * 2.6;
}

export interface Surroundings {
  destination: Vec3;
  neighbours: readonly Walker[];
  terrain: Terrain;
  visitor: Visitor | null;
}

export function walk(walker: Walker, surroundings: Surroundings, seconds: number): void {
  const { destination, neighbours, terrain, visitor } = surroundings;
  const isDrawn = isDrawnTo(walker, visitor);
  if (isDrawn && visitor?.call) {
    gather(walker, { ...surroundings, call: visitor.call }, seconds);
    return;
  }
  const wish =
    isDrawn && visitor
      ? circleAround(walker, visitor.position)
      : headingToward(walker.position, destination);
  const steered = keepingDistance(walker, wish, neighbours, PERSONAL_SPACE);
  const course = aroundBuildings(walker, alongSurface(walker.position, steered), terrain);
  step(walker, { course, pace: 1, terrain }, seconds);
}
