import { BOARD_SIZE } from '../board/board';
import {
  angleBetween,
  type BoardSpot,
  blend,
  normalize,
  sphereToSpot,
  spotToSphere,
  type Vec3,
} from './sphere';
import { CELL, type Terrain } from './terrain';

export interface Route {
  headFor(position: Vec3): Vec3;
}

interface Tile {
  key: number;
  center: Vec3;
}

type TileSpot = Pick<BoardSpot, 'layer' | 'side' | 'x' | 'y'>;

const NEIGHBOURS = [-1, 0, 1].flatMap((x) => [-1, 0, 1].map((y) => ({ x, y })));
const SHORTCUTS = [18, 9, 4, 2];
const PROBE_SPACING = 0.8 * CELL;

const isOnFace = (cell: number) => cell >= 0 && cell < BOARD_SIZE;

function tileSpotAt(position: Vec3): TileSpot {
  const { layer, side, x, y } = sphereToSpot(position, BOARD_SIZE);
  const cellOf = (coordinate: number) =>
    Math.min(BOARD_SIZE - 1, Math.max(0, Math.floor(coordinate)));
  return { layer, side, x: cellOf(x), y: cellOf(y) };
}

function keyOf({ layer, side, x, y }: TileSpot): number {
  const face = layer * 2 + (side === 1 ? 0 : 1);
  return (face * BOARD_SIZE + y) * BOARD_SIZE + x;
}

function centerOf(spot: TileSpot): Vec3 {
  return spotToSphere({ ...spot, x: spot.x + 0.5, y: spot.y + 0.5 }, BOARD_SIZE);
}

function spotsBeside(spot: TileSpot): TileSpot[] {
  return NEIGHBOURS.map((offset) => {
    const beside = { ...spot, x: spot.x + offset.x, y: spot.y + offset.y };
    return isOnFace(beside.x) && isOnFace(beside.y) ? beside : tileSpotAt(centerOf(beside));
  });
}

export function isClearBetween(terrain: Terrain, from: Vec3, to: Vec3): boolean {
  const probes = Math.ceil(angleBetween(from, to) / PROBE_SPACING);
  for (let probe = 1; probe < probes; probe++) {
    const share = probe / probes;
    const along: Vec3 = [from[0] * (1 - share), from[1] * (1 - share), from[2] * (1 - share)];
    if (terrain.isBuilt(normalize(blend(along, to, share)))) return false;
  }
  return true;
}

export function planRoute(terrain: Terrain, destination: Vec3, reach: number): Route {
  const arrivalSpot = tileSpotAt(destination);
  const arrival: Tile = { key: keyOf(arrivalSpot), center: destination };
  const onward = new Map<number, Tile>([[arrival.key, arrival]]);
  const explored = new Set([arrival.key]);
  const frontier = [{ spot: arrivalSpot, tile: arrival }];
  for (const { spot, tile } of frontier) {
    for (const beside of spotsBeside(spot)) {
      const key = keyOf(beside);
      if (explored.has(key)) continue;
      explored.add(key);
      const center = centerOf(beside);
      if (angleBetween(center, destination) > reach || terrain.isBuilt(center)) continue;
      onward.set(key, tile);
      frontier.push({ spot: beside, tile: { key, center } });
    }
  }

  const waypointsFrom = (position: Vec3): Vec3[] => {
    const waypoints: Vec3[] = [];
    let key = keyOf(tileSpotAt(position));
    for (let hop = 0; hop < (SHORTCUTS[0] ?? 0) && key !== arrival.key; hop++) {
      const next = onward.get(key);
      if (!next) break;
      waypoints.push(next.center);
      key = next.key;
    }
    return waypoints;
  };

  return {
    headFor(position) {
      const waypoints = waypointsFrom(position);
      for (const hops of SHORTCUTS) {
        const waypoint = waypoints[Math.min(hops, waypoints.length) - 1];
        if (waypoint && isClearBetween(terrain, position, waypoint)) return waypoint;
      }
      return waypoints[0] ?? destination;
    },
  };
}
