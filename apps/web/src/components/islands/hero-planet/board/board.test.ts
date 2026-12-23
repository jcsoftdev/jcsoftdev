import { describe, expect, it } from 'vitest';
import { BOARD_SIZE, edgeLanes, generateBoard } from './board';
import type { Chip, Point, Side } from './types';

const SEEDS = [11, 23, 47];

function overlaps(a: Chip, b: Chip): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

const cellKey = ({ x, y }: Point) => `${x},${y}`;

const LANE_ON_SIDE: Record<Side, (point: Point) => number | null> = {
  north: ({ x, y }) => (y === 0 ? x : null),
  east: ({ x, y }) => (x === BOARD_SIZE - 1 ? y : null),
  south: ({ x, y }) => (y === BOARD_SIZE - 1 ? x : null),
  west: ({ x, y }) => (x === 0 ? y : null),
};

describe.each(SEEDS)('board from seed %i', (seed) => {
  const board = generateBoard(seed);

  it('is deterministic', () => {
    expect(generateBoard(seed)).toEqual(board);
  });

  it('places chips without overlap and routes a dense board', () => {
    const collisions = board.chips.filter((chip, index) =>
      board.chips.slice(index + 1).some((other) => overlaps(chip, other))
    );
    expect(collisions).toEqual([]);
    expect(board.chips.length).toBeGreaterThan(20);
    expect(board.traces.length).toBeGreaterThan(150);
  });

  it('never lets two traces share a cell or run under a chip', () => {
    const used = new Set<string>();
    for (const { path } of board.traces) {
      for (const point of path) {
        expect(used.has(cellKey(point))).toBe(false);
        used.add(cellKey(point));
      }
    }
    const underChip = board.traces
      .flatMap(({ path }) => path)
      .filter(({ x, y }) =>
        board.chips.some(
          (chip) =>
            x >= chip.x && x < chip.x + chip.width && y >= chip.y && y < chip.y + chip.height
        )
      );
    expect(underChip).toEqual([]);
  });

  it('only turns by 45 degrees between neighbouring cells', () => {
    for (const { path } of board.traces) {
      const headings = path.slice(1).map((point, index) => {
        const previous = path[index] ?? point;
        return Math.round(Math.atan2(point.y - previous.y, point.x - previous.x) / (Math.PI / 4));
      });
      for (const [index, heading] of headings.entries()) {
        const turn = Math.abs(heading - (headings[index - 1] ?? heading));
        expect(Math.min(turn, 8 - turn)).toBeLessThanOrEqual(1);
      }
    }
  });

  it('reaches every shared lane on all four edges so traces cross between faces', () => {
    const expected = edgeLanes(BOARD_SIZE)
      .flatMap(({ lanes }) => lanes)
      .sort((a, b) => a - b);
    for (const laneOf of Object.values(LANE_ON_SIDE)) {
      const reached = board.traces
        .flatMap(({ path }) => path.map(laneOf))
        .filter((lane) => lane !== null)
        .sort((a, b) => a - b);
      expect(reached).toEqual(expected);
    }
  });
});

it('keeps edge lanes symmetric so any two cube faces line up', () => {
  const lanes = edgeLanes(BOARD_SIZE).flatMap((group) => group.lanes);
  const mirrored = lanes.map((lane) => BOARD_SIZE - 1 - lane);
  expect(new Set(mirrored)).toEqual(new Set(lanes));
});
