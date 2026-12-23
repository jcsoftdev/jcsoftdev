import { type Random, randomInt } from './random';
import type { Chip, ChipKind } from './types';

interface ChipClass {
  kind: ChipKind;
  count: number;
  long: readonly [number, number];
  short: readonly [number, number];
  clearance: number;
}

const CHIP_CLASSES: readonly ChipClass[] = [
  { kind: 'processor', count: 1, long: [22, 26], short: [20, 22], clearance: 9 },
  { kind: 'controller', count: 7, long: [11, 15], short: [9, 12], clearance: 6 },
  { kind: 'memory', count: 11, long: [10, 13], short: [4, 5], clearance: 4 },
  { kind: 'passive', count: 34, long: [2, 3], short: [2, 2], clearance: 4 },
];

const EDGE_KEEPOUT = 7;
const PLACEMENT_ATTEMPTS = 80;

function gapBetween(a: Chip, b: Chip): number {
  const horizontal = Math.max(b.x - (a.x + a.width), a.x - (b.x + b.width));
  const vertical = Math.max(b.y - (a.y + a.height), a.y - (b.y + b.height));
  return Math.max(horizontal, vertical);
}

function proposeChip(size: number, chipClass: ChipClass, random: Random): Chip {
  const long = randomInt(random, chipClass.long);
  const short = randomInt(random, chipClass.short);
  const [width, height] = random() < 0.5 ? [long, short] : [short, long];
  return {
    kind: chipClass.kind,
    width,
    height,
    x: randomInt(random, [EDGE_KEEPOUT, size - EDGE_KEEPOUT - width]),
    y: randomInt(random, [EDGE_KEEPOUT, size - EDGE_KEEPOUT - height]),
  };
}

export function planChips(size: number, random: Random): Chip[] {
  const chips: Chip[] = [];
  for (const chipClass of CHIP_CLASSES) {
    for (let placed = 0; placed < chipClass.count; placed++) {
      for (let attempt = 0; attempt < PLACEMENT_ATTEMPTS; attempt++) {
        const candidate = proposeChip(size, chipClass, random);
        if (chips.every((chip) => gapBetween(chip, candidate) >= chipClass.clearance)) {
          chips.push(candidate);
          break;
        }
      }
    }
  }
  return chips;
}
