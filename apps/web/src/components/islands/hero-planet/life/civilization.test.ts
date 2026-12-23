import { describe, expect, it } from 'vitest';
import { generateBoard } from '../board/board';
import { MAX_BEACONS } from '../story/beacon-memory';
import { formRings } from './formation';
import { createInhabitants } from './inhabitants';
import { HOME_RADIUS } from './scale';
import { angleBetween, normalize, type Vec3 } from './sphere';
import { CELL, nearestOpenGround } from './terrain';
import { hears } from './walkers';

const faces = [11, 23, 47].map((seed) => generateBoard(seed).chips);
const found = (beacons: readonly Vec3[] = [], settledFor = 0) =>
  createInhabitants({ faces, beacons, settledFor });

const callSpots = Array.from({ length: 12 }, (_, index) => normalize([index / 20, 0.1, 1]));

const harvestOf = ({ civilization }: ReturnType<typeof found>) =>
  civilization.settlements.reduce((total, { harvest }) => total + harvest, 0);

describe('civilization', () => {
  it('tells the same story every time', () => {
    const [first, second] = [found(), found()];
    first.liveUntil(12, null);
    second.liveUntil(12, null);
    expect(first.civilization.walkers).toEqual(second.civilization.walkers);
  });

  it('keeps carrying energy home instead of getting stuck', () => {
    const world = found();
    world.liveUntil(30, null);
    const early = harvestOf(world);
    world.liveUntil(60, null);
    expect(early).toBeGreaterThan(world.civilization.settlements.length);
    expect(harvestOf(world)).toBeGreaterThan(early * 1.6);
  });

  it('gives every home room to stand, an open door and something to harvest', () => {
    const { terrain } = found().civilization;
    expect(terrain.colonies.length).toBeGreaterThan(9);
    for (const { home, door, gardens } of terrain.colonies) {
      expect(terrain.isBuilt(door)).toBe(false);
      expect(gardens.length).toBeGreaterThan(0);
      const neighbours = terrain.colonies.filter((other) => other.home !== home);
      for (const other of neighbours) {
        expect(angleBetween(home.position, other.home.position)).toBeGreaterThan(2 * HOME_RADIUS);
      }
    }
  });

  it('never walks through a chip', () => {
    const world = found();
    for (let second = 5; second <= 25; second += 5) {
      world.liveUntil(second, null);
      const { walkers, terrain } = world.civilization;
      expect(walkers.filter(({ position }) => terrain.isBuilt(position))).toEqual([]);
    }
  });

  it.each([
    'open ground',
    'a chip',
  ])('gathers everyone exactly where the visitor calls on %s', (place) => {
    const world = found();
    world.liveUntil(20, null);
    const { walkers, beacons, terrain } = world.civilization;
    const isWanted = (spot: Vec3) => terrain.isBuilt(spot) === (place === 'a chip');
    const call = callSpots.find(isWanted) ?? [0, 0, 1];
    const listeners = walkers.filter((walker) => hears(walker, call));
    const formation = formRings(terrain, nearestOpenGround(terrain, call), listeners);

    expect(world.callTo(call)).toBe(listeners.length);
    expect(beacons.map(({ position }) => position)).toEqual([call]);
    world.liveUntil(30.9, null);
    expect(world.isAnswering).toBe(true);
    const inPlace = [...formation].filter(
      ([{ position }, place]) => angleBetween(position, place) < CELL
    );
    expect(inPlace.length / listeners.length).toBeGreaterThan(0.85);

    world.liveUntil(31.2, null);
    expect(world.isAnswering).toBe(false);
  });

  it('ignores a call before anyone is born', () => {
    const world = found();
    world.liveUntil(1, null);
    expect(world.callTo([0, 0, 1])).toBe(0);
    expect(world.isAnswering).toBe(false);
  });

  it('greets a returning visitor with a grown world and at most the last beacons', () => {
    const kept = Array.from({ length: MAX_BEACONS }, (): Vec3 => [0, 1, 0]);
    const world = found(kept, 34);
    const { settlements, walkers, beacons } = world.civilization;
    expect(settlements.every(({ harvest, energy }) => harvest > 0 && energy === 1)).toBe(true);
    expect(walkers.every(({ bornAt }) => bornAt === 0)).toBe(true);

    world.callTo([0, 0, 1]);
    world.liveUntil(43, null);
    expect(beacons).toHaveLength(MAX_BEACONS);
    expect(beacons.at(-1)?.position).toEqual([0, 0, 1]);
  });
});
