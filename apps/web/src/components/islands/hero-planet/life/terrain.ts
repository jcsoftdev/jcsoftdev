import { BOARD_SIZE } from '../board/board';
import { createRandom, type Random } from '../board/random';
import type { Chip } from '../board/types';
import { HOME_RADIUS } from './scale';
import {
  angleBetween,
  dot,
  facingNorth,
  type Pose,
  sphereToSpot,
  spotToSphere,
  travel,
  turned,
  type Vec3,
} from './sphere';
import { CELL } from './terrain-grid';

export { CELL };

export interface Colony {
  home: Pose;
  door: Vec3;
  gardens: Vec3[];
}

export interface Terrain {
  colonies: Colony[];
  isBuilt(position: Vec3): boolean;
}

const TERRAIN_SEED = 71;
const FACE_SIDES = [1, -1] as const;
const CHIP_CLEARANCE = 1.1;
const HOME_CLEARANCE = HOME_RADIUS + 0.7 * CELL;
const DOORSTEP = HOME_RADIUS + 1.8 * CELL;
const DOOR_DIRECTIONS = 12;
const HOMES_PER_FACE = 4;
const HOME_SPACING = 16 * CELL;
const HOME_GROUND = HOME_RADIUS / CELL + 0.6;
const GARDENS_PER_COLONY = 2;
const GARDEN_GROUND = 1.8;
const GARDEN_REACH: readonly [number, number] = [8.5 * CELL, 17 * CELL];
const GARDEN_SPACING = 5 * CELL;
const PLACEMENT_ATTEMPTS = 900;
const OPEN_GROUND_DIRECTIONS = 24;
const OPEN_GROUND_RINGS = 40;

export function nearestOpenGround(terrain: Terrain, position: Vec3): Vec3 {
  if (!terrain.isBuilt(position)) return position;
  const north = facingNorth(position);
  for (let ring = 1; ring <= OPEN_GROUND_RINGS; ring++) {
    for (let index = 0; index < OPEN_GROUND_DIRECTIONS; index++) {
      const angle = (index / OPEN_GROUND_DIRECTIONS) * Math.PI * 2;
      const heading = turned({ position, heading: north }, angle);
      const candidate = travel({ position, heading }, ring * 0.5 * CELL).position;
      if (!terrain.isBuilt(candidate)) return candidate;
    }
  }
  return position;
}

function gapToChip({ x, y, width, height }: Chip, spotX: number, spotY: number): number {
  const beyondX = Math.max(x - spotX, spotX - (x + width));
  const beyondY = Math.max(y - spotY, spotY - (y + height));
  return Math.max(beyondX, beyondY);
}

function gapToChips(faces: readonly (readonly Chip[])[], position: Vec3): number {
  const { layer, x, y } = sphereToSpot(position, BOARD_SIZE);
  return Math.min(...(faces[layer] ?? []).map((chip) => gapToChip(chip, x, y)));
}

function isFarFrom(others: readonly Vec3[], position: Vec3, distance: number): boolean {
  return others.every((other) => angleBetween(other, position) >= distance);
}

function placeHomes(faces: readonly (readonly Chip[])[], random: Random): Vec3[] {
  const homes: Vec3[] = [];
  for (const layer of faces.keys()) {
    for (const side of FACE_SIDES) {
      const settledBefore = homes.length;
      for (let attempt = 0; attempt < PLACEMENT_ATTEMPTS; attempt++) {
        if (homes.length - settledBefore === HOMES_PER_FACE) break;
        const [x, y] = [random() * BOARD_SIZE, random() * BOARD_SIZE];
        const position = spotToSphere({ layer, side, x, y }, BOARD_SIZE);
        const hasRoom = gapToChips(faces, position) > HOME_GROUND;
        if (hasRoom && isFarFrom(homes, position, HOME_SPACING)) homes.push(position);
      }
    }
  }
  return homes;
}

function plantGardens(
  faces: readonly (readonly Chip[])[],
  home: Vec3,
  taken: { homes: readonly Vec3[]; gardens: readonly Vec3[] },
  random: Random
): Vec3[] {
  const planted: Vec3[] = [];
  const north = facingNorth(home);
  const [near, far] = GARDEN_REACH;
  for (let attempt = 0; attempt < PLACEMENT_ATTEMPTS; attempt++) {
    if (planted.length === GARDENS_PER_COLONY) break;
    const heading = turned({ position: home, heading: north }, random() * Math.PI * 2);
    const { position } = travel({ position: home, heading }, near + random() * (far - near));
    const hasRoom =
      gapToChips(faces, position) > GARDEN_GROUND &&
      isFarFrom(taken.homes, position, near) &&
      isFarFrom([...taken.gardens, ...planted], position, GARDEN_SPACING);
    if (hasRoom) planted.push(position);
  }
  return planted;
}

function openDoor(home: Vec3, isBuilt: Terrain['isBuilt']): Pose & { door: Vec3 } {
  const north = facingNorth(home);
  for (let index = 0; index < DOOR_DIRECTIONS; index++) {
    const angle = (index / DOOR_DIRECTIONS) * Math.PI * 2;
    const heading = turned({ position: home, heading: north }, angle);
    const door = travel({ position: home, heading }, DOORSTEP).position;
    if (!isBuilt(door)) return { position: home, heading, door };
  }
  return { position: home, heading: north, door: home };
}

export function surveyTerrain(faces: readonly (readonly Chip[])[]): Terrain {
  const random = createRandom(TERRAIN_SEED);
  const homes = placeHomes(faces, random);
  const nearHome = Math.cos(HOME_CLEARANCE);
  const isBuilt = (position: Vec3) => {
    if (homes.some((home) => dot(home, position) > nearHome)) return true;
    const { layer, x, y } = sphereToSpot(position, BOARD_SIZE);
    return (faces[layer] ?? []).some((chip) => gapToChip(chip, x, y) < CHIP_CLEARANCE);
  };
  const gardens: Vec3[] = [];
  const colonies = homes.map((site): Colony => {
    const { door, ...home } = openDoor(site, isBuilt);
    const planted = plantGardens(faces, site, { homes, gardens }, random);
    gardens.push(...planted);
    return { home, door, gardens: planted };
  });
  return { colonies, isBuilt };
}
