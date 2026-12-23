import { generateBoard } from './board';
import { type BoardInstances, partInstances, traceInstances } from './instances';

const FACE_SEEDS = [11, 23, 47];

const faces = FACE_SEEDS.map((seed): BoardInstances => {
  const board = generateBoard(seed);
  return { traces: traceInstances(board), parts: partInstances(board), chips: board.chips };
});

self.postMessage(faces, {
  transfer: faces.flatMap(({ traces, parts }) => [traces.buffer, parts.buffer]),
});
