export interface Point {
  x: number;
  y: number;
}

export type ChipKind = 'processor' | 'controller' | 'memory' | 'passive';

export interface Chip extends Point {
  kind: ChipKind;
  width: number;
  height: number;
}

export type Side = 'north' | 'east' | 'south' | 'west';

export interface Pin extends Point {
  side: Side;
  escape: number;
}

export interface Trace {
  path: Point[];
  halfWidth: number;
  bus: number;
  lane: number;
}

export interface Via extends Point {
  radius: number;
}

export interface Board {
  size: number;
  chips: Chip[];
  pins: Pin[];
  traces: Trace[];
  vias: Via[];
}
