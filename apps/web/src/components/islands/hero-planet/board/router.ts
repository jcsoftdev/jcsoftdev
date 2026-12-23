import type { Point } from './types';

export interface RouteEnd extends Point {
  heading: number;
}

const HEADINGS: readonly Point[] = [
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
  { x: -1, y: 1 },
  { x: -1, y: 0 },
  { x: -1, y: -1 },
  { x: 0, y: -1 },
  { x: 1, y: -1 },
];
const HEADING_COUNT = HEADINGS.length;
const TURNS = [0, 1, -1] as const;

const STRAIGHT_COST = 10;
const DIAGONAL_COST = 14;
const TURN_COST = 16;
const GREED = 1.15;
const MAX_EXPANSIONS = 12_000;
const MAX_DETOUR = 1.7;
const DETOUR_ALLOWANCE = 8;
const UNREACHED = 0x7fffffff;
const NO_PARENT = -1;

function octileDistance(dx: number, dy: number): number {
  const long = Math.max(Math.abs(dx), Math.abs(dy));
  const short = Math.min(Math.abs(dx), Math.abs(dy));
  return STRAIGHT_COST * (long - short) + DIAGONAL_COST * short;
}

export function headingOf({ x, y }: Point): number {
  return HEADINGS.findIndex((heading) => heading.x === Math.sign(x) && heading.y === Math.sign(y));
}

export function turnHeading(heading: number, eighths: number): number {
  return (heading + eighths + HEADING_COUNT) % HEADING_COUNT;
}

function isGentleTurn(from: number, to: number): boolean {
  return TURNS.some((turn) => turnHeading(from, turn) === to);
}

function isDirect(path: readonly Point[]): boolean {
  const start = path[0];
  const end = path.at(-1);
  if (!start || !end) return false;
  const span = Math.max(Math.abs(end.x - start.x), Math.abs(end.y - start.y));
  return path.length <= span * MAX_DETOUR + DETOUR_ALLOWANCE && !crossesItself(path);
}

function crossesItself(path: readonly Point[]): boolean {
  return new Set(path.map(({ x, y }) => `${x},${y}`)).size < path.length;
}

class StateQueue {
  private readonly heap: { state: number; priority: number }[] = [];

  get isEmpty(): boolean {
    return this.heap.length === 0;
  }

  push(state: number, priority: number): void {
    const { heap } = this;
    const entry = { state, priority };
    let index = heap.length;
    heap.push(entry);
    while (index > 0) {
      const parentIndex = (index - 1) >> 1;
      const parent = heap[parentIndex];
      if (!parent || parent.priority <= priority) break;
      heap[index] = parent;
      index = parentIndex;
    }
    heap[index] = entry;
  }

  pop(): number | undefined {
    const { heap } = this;
    const top = heap[0];
    const last = heap.pop();
    if (!top || !last || heap.length === 0) return top?.state;
    let index = 0;
    for (;;) {
      const left = heap[2 * index + 1];
      const right = heap[2 * index + 2];
      if (!left) break;
      const useRight = right !== undefined && right.priority < left.priority;
      const child = useRight ? right : left;
      if (child.priority >= last.priority) break;
      heap[index] = child;
      index = 2 * index + (useRight ? 2 : 1);
    }
    heap[index] = last;
    return top.state;
  }
}

export class RoutingGrid {
  private readonly occupied: Uint8Array;
  private readonly cost: Int32Array;
  private readonly parent: Int32Array;

  constructor(readonly size: number) {
    this.occupied = new Uint8Array(size * size);
    this.blockBorder();
    this.cost = new Int32Array(size * size * HEADING_COUNT);
    this.parent = new Int32Array(size * size * HEADING_COUNT);
  }

  isFree(x: number, y: number): boolean {
    return this.contains(x, y) && this.occupied[y * this.size + x] === 0;
  }

  block(x: number, y: number): void {
    if (this.contains(x, y)) this.occupied[y * this.size + x] = 1;
  }

  blockRect(x: number, y: number, width: number, height: number): void {
    for (let row = y; row < y + height; row++) {
      for (let column = x; column < x + width; column++) this.block(column, row);
    }
  }

  blockPath(path: readonly Point[]): void {
    for (const { x, y } of path) this.block(x, y);
  }

  step(from: Point, heading: number): Point | null {
    const step = HEADINGS[heading];
    if (!step || !this.isFree(from.x + step.x, from.y + step.y)) return null;
    if (!this.leavesDiagonalGap(from, step)) return null;
    return { x: from.x + step.x, y: from.y + step.y };
  }

  route(start: RouteEnd, goal: RouteEnd): Point[] | null {
    const { size, parent } = this;
    const cost = this.cost.fill(UNREACHED);
    const goalCell = goal.y * size + goal.x;
    const startState = (start.y * size + start.x) * HEADING_COUNT + start.heading;
    const queue = new StateQueue();
    cost[startState] = 0;
    parent[startState] = NO_PARENT;
    queue.push(startState, 0);

    for (let expansions = 0; !queue.isEmpty && expansions < MAX_EXPANSIONS; expansions++) {
      const state = queue.pop() ?? startState;
      const cell = Math.floor(state / HEADING_COUNT);
      const heading = state % HEADING_COUNT;
      if (cell === goalCell && isGentleTurn(heading, goal.heading)) {
        const path = this.tracePath(state);
        return isDirect(path) ? path : null;
      }
      const position = { x: cell % size, y: Math.floor(cell / size) };
      const reached = cost[state] ?? UNREACHED;

      for (const turn of TURNS) {
        const nextHeading = turnHeading(heading, turn);
        const step = HEADINGS[nextHeading];
        if (!step) continue;
        const x = position.x + step.x;
        const y = position.y + step.y;
        const arrives = x === goal.x && y === goal.y;
        if (!arrives && !this.isFree(x, y)) continue;
        if (!this.leavesDiagonalGap(position, step)) continue;
        const stepCost = step.x !== 0 && step.y !== 0 ? DIAGONAL_COST : STRAIGHT_COST;
        const nextCost = reached + stepCost + (turn === 0 ? 0 : TURN_COST);
        const nextState = (y * size + x) * HEADING_COUNT + nextHeading;
        if (nextCost >= (cost[nextState] ?? UNREACHED)) continue;
        cost[nextState] = nextCost;
        parent[nextState] = state;
        queue.push(nextState, nextCost + GREED * octileDistance(goal.x - x, goal.y - y));
      }
    }
    return null;
  }

  private blockBorder(): void {
    const last = this.size - 1;
    this.blockRect(0, 0, this.size, 1);
    this.blockRect(0, last, this.size, 1);
    this.blockRect(0, 0, 1, this.size);
    this.blockRect(last, 0, 1, this.size);
  }

  private contains(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.size && y < this.size;
  }

  private leavesDiagonalGap(from: Point, step: Point): boolean {
    if (step.x === 0 || step.y === 0) return true;
    return this.isFree(from.x + step.x, from.y) || this.isFree(from.x, from.y + step.y);
  }

  private tracePath(goalState: number): Point[] {
    const path: Point[] = [];
    for (let state = goalState; state !== NO_PARENT; state = this.parent[state] ?? NO_PARENT) {
      const cell = Math.floor(state / HEADING_COUNT);
      path.push({ x: cell % this.size, y: Math.floor(cell / this.size) });
    }
    return path.reverse();
  }
}

export function straightRuns(path: readonly Point[]): Point[] {
  return path.filter((point, index) => {
    const before = path[index - 1];
    const after = path[index + 1];
    if (!before || !after) return true;
    return after.x - point.x !== point.x - before.x || after.y - point.y !== point.y - before.y;
  });
}
