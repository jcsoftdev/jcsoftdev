import type { BoardInstances } from './instances';

export async function loadFaces(signal: AbortSignal): Promise<BoardInstances[]> {
  const worker = new Worker(new URL('./board-worker.ts', import.meta.url), { type: 'module' });
  try {
    return await new Promise<BoardInstances[]>((resolve, reject) => {
      worker.onmessage = ({ data }: MessageEvent<BoardInstances[]>) => resolve(data);
      worker.onerror = ({ message }) => reject(new Error(`Board layout failed: ${message}`));
      signal.addEventListener('abort', () => reject(signal.reason), { once: true });
    });
  } finally {
    worker.terminate();
  }
}
