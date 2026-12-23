import { angleBetween, facingNorth, travel, turned, type Vec3 } from './sphere';
import { CELL, type Terrain } from './terrain';

const FIRST_RING = 5 * CELL;
const RING_SPACING = 3.6 * CELL;
const PLACE_SPACING = 3.2 * CELL;
const OUTERMOST_RING = 12;

function placesAround(terrain: Terrain, center: Vec3, needed: number): Vec3[] {
  const places: Vec3[] = [];
  const north = facingNorth(center);
  for (let ring = 0; ring < OUTERMOST_RING && places.length < needed; ring++) {
    const radius = FIRST_RING + ring * RING_SPACING;
    const count = Math.floor((Math.PI * 2 * radius) / PLACE_SPACING);
    for (let index = 0; index < count; index++) {
      const heading = turned({ position: center, heading: north }, (index / count) * Math.PI * 2);
      const { position } = travel({ position: center, heading }, radius);
      if (!terrain.isBuilt(position)) places.push(position);
    }
  }
  return places.slice(0, needed);
}

export function formRings<Member extends { position: Vec3 }>(
  terrain: Terrain,
  center: Vec3,
  members: readonly Member[]
): Map<Member, Vec3> {
  const waiting = new Set(members);
  const formation = new Map<Member, Vec3>();
  for (const place of placesAround(terrain, center, members.length)) {
    let closest: Member | null = null;
    let shortest = Number.POSITIVE_INFINITY;
    for (const member of waiting) {
      const distance = angleBetween(member.position, place);
      if (distance >= shortest) continue;
      closest = member;
      shortest = distance;
    }
    if (!closest) break;
    waiting.delete(closest);
    formation.set(closest, place);
  }
  return formation;
}
