import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // Each test boots an in-process Postgres (PGlite) and runs migrations; on CI
    // runners two such files in parallel can exceed the 10 s default hook timeout.
    hookTimeout: 60_000,
    testTimeout: 60_000,
    fileParallelism: false,
  },
  resolve: { alias: { '@': new URL('./src', import.meta.url).pathname } },
});
