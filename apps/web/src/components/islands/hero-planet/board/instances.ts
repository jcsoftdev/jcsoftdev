import { createRandom } from './random';
import { straightRuns } from './router';
import type { Board, Chip, ChipKind, Pin, Side } from './types';

export const TRACE_STRIDE = 7;
export const PART_STRIDE = 7;

export const PartLayer = { chip: 0, pad: 1, via: 2 } as const;
type PartLayerIndex = (typeof PartLayer)[keyof typeof PartLayer];

const CELL_CENTER = 0.5;
const LANES_PER_BUS = 8;
const BUS_CODES = 32;
const CODE_RANGE = LANES_PER_BUS * BUS_CODES - 1;

const CORNER_RADIUS: Record<ChipKind, number> = {
  processor: 0.9,
  controller: 0.6,
  memory: 0.35,
  passive: 0.25,
};
const CHIP_FINISH: Record<ChipKind, readonly [number, number]> = {
  processor: [0.8, 1],
  controller: [0.5, 0.75],
  memory: [0.3, 0.45],
  passive: [0.05, 0.1],
};
const PAD_HALF_LENGTH = 0.5;
const PAD_HALF_WIDTH = 0.27;
const PAD_RADIUS = 0.08;
const PAD_TOWARD_CHIP: Record<Side, readonly [number, number]> = {
  north: [0, 0.3],
  east: [-0.3, 0],
  south: [0, -0.3],
  west: [0.3, 0],
};

export interface BoardInstances {
  traces: Float32Array<ArrayBuffer>;
  parts: Float32Array<ArrayBuffer>;
  chips: readonly Chip[];
}

export function netCode(bus: number, lane: number): number {
  return ((bus % BUS_CODES) * LANES_PER_BUS + (lane % LANES_PER_BUS)) / CODE_RANGE;
}

function extendToEdge(coordinate: number, size: number): number {
  if (coordinate === 0) return 0;
  if (coordinate === size - 1) return size;
  return coordinate + CELL_CENTER;
}

export function traceInstances({ traces, size }: Board): Float32Array<ArrayBuffer> {
  const values: number[] = [];
  for (const { path, halfWidth, bus, lane } of traces) {
    const corners = straightRuns(path).map(({ x, y }) => ({
      x: extendToEdge(x, size),
      y: extendToEdge(y, size),
    }));
    let travelled = 0;
    for (const [index, end] of corners.entries()) {
      const start = corners[index - 1];
      if (!start) continue;
      values.push(start.x, start.y, end.x, end.y, travelled, halfWidth, netCode(bus, lane));
      travelled += Math.hypot(end.x - start.x, end.y - start.y);
    }
  }
  return new Float32Array(values);
}

function padBox({ x, y, side }: Pin): readonly [number, number, number, number] {
  const [shiftX, shiftY] = PAD_TOWARD_CHIP[side];
  const vertical = side === 'north' || side === 'south';
  return [
    x + CELL_CENTER + shiftX,
    y + CELL_CENTER + shiftY,
    vertical ? PAD_HALF_WIDTH : PAD_HALF_LENGTH,
    vertical ? PAD_HALF_LENGTH : PAD_HALF_WIDTH,
  ];
}

export function partInstances({ chips, pins, vias, size }: Board): Float32Array<ArrayBuffer> {
  const values: number[] = [];
  const random = createRandom(size + chips.length);
  const pushPart = (
    box: readonly [number, number, number, number],
    radius: number,
    layer: PartLayerIndex,
    finish: number
  ) => values.push(...box, radius, layer, finish);

  for (const { x, y, width, height, kind } of chips) {
    const [low, high] = CHIP_FINISH[kind];
    pushPart(
      [x + width / 2, y + height / 2, width / 2, height / 2],
      CORNER_RADIUS[kind],
      PartLayer.chip,
      low + (high - low) * random()
    );
  }
  for (const pin of pins) pushPart(padBox(pin), PAD_RADIUS, PartLayer.pad, 0);
  for (const { x, y, radius } of vias) {
    pushPart([x + CELL_CENTER, y + CELL_CENTER, radius, radius], radius, PartLayer.via, 0);
  }
  return new Float32Array(values);
}
