import { planChips } from './floorplan';
import { createRandom, type Random, randomInt } from './random';
import { headingOf, RoutingGrid, turnHeading } from './router';
import type { Board, Chip, ChipKind, Pin, Point, Side, Trace, Via } from './types';

export const BOARD_SIZE = 112;

const SIDES: readonly Side[] = ['north', 'east', 'south', 'west'];
const OUTWARD: Record<Side, Point> = {
  north: { x: 0, y: -1 },
  east: { x: 1, y: 0 },
  south: { x: 0, y: 1 },
  west: { x: -1, y: 0 },
};
const OPPOSITE: Record<Side, Side> = { north: 'south', east: 'west', south: 'north', west: 'east' };

const SIGNAL_HALF_WIDTH = 0.15;
const POWER_HALF_WIDTH = 0.26;
const VIA_RADIUS = 0.42;
const STITCH_VIA_RADIUS = 0.26;

interface EdgeLaneGroup {
  first: number;
  count: number;
  halfWidth: number;
}

const EDGE_LANE_GROUPS: readonly EdgeLaneGroup[] = [
  { first: 12, count: 8, halfWidth: SIGNAL_HALF_WIDTH },
  { first: 30, count: 4, halfWidth: POWER_HALF_WIDTH },
];

const BUS_LANES: Record<ChipKind, number> = { processor: 10, controller: 8, memory: 6, passive: 1 };
const LINKS_PER_CHIP = 3;
const FAN_OUT_GROUP = 6;
const FAN_OUT_CHANCE = 0.9;
const FAN_OUT_DIAGONAL: readonly [number, number] = [1, 4];
const MIN_TRACE_CELLS = 4;
const EDGE_STUB_CELLS = 2;
const EDGE_ESCAPE = 4;
const PIN_ESCAPE = 1;
const STITCH_CLUSTERS = 22;
const STITCH_PITCH = 2;
const STITCH_SPAN: readonly [number, number] = [2, 5];

interface PinRow {
  chip: Chip;
  side: Side;
  pins: Pin[];
}

export function edgeLanes(size: number): (EdgeLaneGroup & { lanes: number[] })[] {
  return EDGE_LANE_GROUPS.flatMap((group) => {
    const lanes = Array.from({ length: group.count }, (_, index) => group.first + index);
    const mirrored = lanes.map((lane) => size - 1 - lane).reverse();
    return [
      { ...group, lanes },
      { ...group, lanes: mirrored },
    ];
  });
}

function pinRow(chip: Chip, side: Side): PinRow {
  const horizontal = side === 'north' || side === 'south';
  const span = horizontal ? chip.width : chip.height;
  const pins = Array.from({ length: Math.max(span - 2, 1) }, (_, index): Pin => {
    const offset = Math.min(index + 1, span - 1);
    if (horizontal) {
      return {
        side,
        escape: PIN_ESCAPE,
        x: chip.x + offset,
        y: side === 'north' ? chip.y - 1 : chip.y + chip.height,
      };
    }
    return {
      side,
      escape: PIN_ESCAPE,
      x: side === 'west' ? chip.x - 1 : chip.x + chip.width,
      y: chip.y + offset,
    };
  });
  return { chip, side, pins };
}

function hasPinsOn(chip: Chip, side: Side): boolean {
  if (chip.kind !== 'passive') return true;
  const horizontal = side === 'east' || side === 'west';
  return horizontal === chip.width >= chip.height;
}

function centerOf(chip: Chip): Point {
  return { x: chip.x + chip.width / 2, y: chip.y + chip.height / 2 };
}

function squaredDistance(a: Point, b: Point): number {
  return (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
}

function middleOf(points: readonly Point[]): Point {
  const middle = points[Math.floor(points.length / 2)];
  return middle ?? { x: 0, y: 0 };
}

function facingSide(from: Chip, to: Chip): Side {
  const a = centerOf(from);
  const b = centerOf(to);
  if (Math.abs(b.x - a.x) > Math.abs(b.y - a.y)) return b.x > a.x ? 'east' : 'west';
  return b.y > a.y ? 'south' : 'north';
}

function escapePath(pin: Pin): Point[] {
  const { x, y } = OUTWARD[pin.side];
  return Array.from({ length: pin.escape + 1 }, (_, step) => ({
    x: pin.x + x * step,
    y: pin.y + y * step,
  }));
}

class BoardRouter {
  readonly traces: Trace[] = [];
  readonly vias: Via[] = [];
  readonly rows: PinRow[];
  private readonly grid: RoutingGrid;
  private busCount = 0;

  constructor(
    private readonly size: number,
    private readonly chips: readonly Chip[],
    private readonly random: Random
  ) {
    this.grid = new RoutingGrid(size);
    this.rows = chips.flatMap((chip) =>
      SIDES.filter((side) => hasPinsOn(chip, side)).map((side) => pinRow(chip, side))
    );
    for (const { x, y, width, height } of chips) this.grid.blockRect(x, y, width, height);
    for (const pin of this.rows.flatMap((row) => row.pins)) this.reserve(pin);
  }

  routeEdges(): void {
    for (const side of SIDES) {
      for (const { lanes } of edgeLanes(this.size)) {
        for (const lane of lanes) this.reserve(this.edgePad(side, lane));
      }
    }
    for (const { lanes, halfWidth } of edgeLanes(this.size)) {
      for (const side of SIDES) {
        const pads = lanes.map((lane) => this.edgePad(side, lane));
        const bus = this.busCount++;
        const targets = this.takeNearestPins(side, middleOf(pads), pads.length);
        for (const [lane, pad] of pads.entries()) {
          const target = targets[lane];
          const connected = target && this.connect(pad, target, { halfWidth, bus, lane });
          if (!connected) this.fanOut(pad, EDGE_STUB_CELLS + lane, 0, { halfWidth, bus, lane });
        }
      }
    }
  }

  routeChips(): void {
    for (const [from, to] of this.chipLinks()) {
      const side = facingSide(from, to);
      const lanes = Math.min(BUS_LANES[from.kind], BUS_LANES[to.kind]);
      const sources = this.takePins(from, side, centerOf(to), lanes);
      const targets = this.takePins(to, OPPOSITE[side], centerOf(from), sources.length);
      const bus = this.busCount++;
      for (const [lane, target] of targets.entries()) {
        const source = sources[lane];
        if (source) this.connect(source, target, { halfWidth: SIGNAL_HALF_WIDTH, bus, lane });
      }
    }
  }

  fanOutUnusedPins(): void {
    for (const row of this.rows) {
      const turn = this.random() < 0.5 ? 1 : -1;
      for (let first = 0; first < row.pins.length; first += FAN_OUT_GROUP) {
        if (this.random() > FAN_OUT_CHANCE) continue;
        const bus = this.busCount++;
        const diagonal = turn * randomInt(this.random, FAN_OUT_DIAGONAL);
        const group = row.pins.slice(first, first + FAN_OUT_GROUP);
        for (const [lane, pin] of group.entries()) {
          const straight = 1 + (turn > 0 ? group.length - lane : lane + 1);
          this.fanOut(pin, straight, diagonal, { halfWidth: SIGNAL_HALF_WIDTH, bus, lane });
        }
      }
    }
  }

  stitchGround(): void {
    for (let cluster = 0; cluster < STITCH_CLUSTERS; cluster++) {
      const columns = randomInt(this.random, STITCH_SPAN);
      const rows = randomInt(this.random, STITCH_SPAN);
      const x = randomInt(this.random, [2, this.size - 2 - columns * STITCH_PITCH]);
      const y = randomInt(this.random, [2, this.size - 2 - rows * STITCH_PITCH]);
      for (let index = 0; index < columns * rows; index++) {
        const via = {
          x: x + (index % columns) * STITCH_PITCH,
          y: y + Math.floor(index / columns) * STITCH_PITCH,
        };
        if (!this.grid.isFree(via.x, via.y)) continue;
        this.grid.block(via.x, via.y);
        this.vias.push({ ...via, radius: STITCH_VIA_RADIUS });
      }
    }
  }

  private reserve(pin: Pin): void {
    this.grid.blockPath(escapePath(pin));
  }

  private edgePad(side: Side, lane: number): Pin {
    const last = this.size - 1;
    const position: Record<Side, Point> = {
      north: { x: lane, y: 0 },
      east: { x: last, y: lane },
      south: { x: lane, y: last },
      west: { x: 0, y: lane },
    };
    return { ...position[side], side: OPPOSITE[side], escape: EDGE_ESCAPE };
  }

  private takeNearestPins(side: Side, near: Point, count: number): Pin[] {
    const candidates = this.rows
      .filter((row) => row.side === side && row.pins.length >= count)
      .sort(
        (a, b) => squaredDistance(middleOf(a.pins), near) - squaredDistance(middleOf(b.pins), near)
      );
    const nearest = candidates[0];
    return nearest ? this.takePins(nearest.chip, side, near, count) : [];
  }

  private takePins(chip: Chip, side: Side, toward: Point, count: number): Pin[] {
    const row = this.rows.find((candidate) => candidate.chip === chip && candidate.side === side);
    if (!row) return [];
    const lanes = Math.min(count, row.pins.length);
    let best = 0;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (let first = 0; first + lanes <= row.pins.length; first++) {
      const distance = squaredDistance(middleOf(row.pins.slice(first, first + lanes)), toward);
      if (distance < bestDistance) {
        best = first;
        bestDistance = distance;
      }
    }
    return row.pins.splice(best, lanes);
  }

  private chipLinks(): [Chip, Chip][] {
    const linkable = this.chips.filter((chip) => chip.kind !== 'passive');
    const links = new Map<string, [Chip, Chip]>();
    for (const [index, chip] of linkable.entries()) {
      const nearest = linkable
        .map((other, otherIndex) => ({ other, otherIndex }))
        .filter(({ other }) => other !== chip)
        .sort(
          (a, b) =>
            squaredDistance(centerOf(chip), centerOf(a.other)) -
            squaredDistance(centerOf(chip), centerOf(b.other))
        )
        .slice(0, LINKS_PER_CHIP);
      for (const { other, otherIndex } of nearest) {
        const key = [index, otherIndex].sort((a, b) => a - b).join('-');
        links.set(key, [chip, other]);
      }
    }
    return [...links.values()];
  }

  private connect(from: Pin, to: Pin, net: Omit<Trace, 'path'>): boolean {
    const departure = escapePath(from);
    const arrival = escapePath(to).reverse();
    const exit = departure.pop();
    const entry = arrival.shift();
    if (!exit || !entry) return false;
    const route = this.grid.route(
      { ...exit, heading: headingOf(OUTWARD[from.side]) },
      { ...entry, heading: headingOf(OUTWARD[OPPOSITE[to.side]]) }
    );
    if (!route) return false;
    this.addTrace([...departure, ...route, ...arrival], net);
    return true;
  }

  private fanOut(pin: Pin, straight: number, diagonal: number, net: Omit<Trace, 'path'>): void {
    const heading = headingOf(OUTWARD[pin.side]);
    const diagonalHeading = turnHeading(heading, Math.sign(diagonal));
    const path = escapePath(pin);
    let position = path.at(-1) ?? pin;
    for (let step = 0; step < straight + Math.abs(diagonal); step++) {
      const next = this.grid.step(position, step < straight ? heading : diagonalHeading);
      if (!next) break;
      path.push(next);
      position = next;
    }
    if (path.length < MIN_TRACE_CELLS) return;
    this.addTrace(path, net);
    this.vias.push({ ...position, radius: VIA_RADIUS });
  }

  private addTrace(path: Point[], net: Omit<Trace, 'path'>): void {
    this.grid.blockPath(path);
    this.traces.push({ ...net, path });
  }
}

export function generateBoard(seed: number, size = BOARD_SIZE): Board {
  const random = createRandom(seed);
  const chips = planChips(size, random);
  const router = new BoardRouter(size, chips, random);
  const pins = router.rows.flatMap((row) => row.pins);
  router.routeEdges();
  router.routeChips();
  router.fanOutUnusedPins();
  router.stitchGround();
  return { size, chips, pins, traces: router.traces, vias: router.vias };
}
