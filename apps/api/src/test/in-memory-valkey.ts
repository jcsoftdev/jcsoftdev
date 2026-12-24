import type { ValkeyClient } from '../lib/valkey.js';

export interface InMemoryValkey extends ValkeyClient {
  windows: Map<string, number>;
}

export function inMemoryValkey(): InMemoryValkey {
  const store = new Map<string, string>();
  const windows = new Map<string, number>();
  return {
    windows,
    get: async (key) => store.get(key) ?? null,
    set: async (key, value) => {
      store.set(key, value);
      return 'OK';
    },
    del: async (key) => Number(store.delete(key)),
    increment: async (key, windowSeconds) => {
      const count = Number(store.get(key) ?? 0) + 1;
      store.set(key, String(count));
      if (!windows.has(key)) windows.set(key, windowSeconds);
      return count;
    },
  };
}
