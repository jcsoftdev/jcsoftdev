import { describe, expect, it } from 'vitest';
import { inMemoryValkey } from '../test/in-memory-valkey.js';
import { checkRateLimit, type RateLimitResult } from './rate-limit.js';

describe('checkRateLimit', () => {
  it('allows the first request (count 1 of N)', async () => {
    const valkey = inMemoryValkey();
    const result = await checkRateLimit(valkey, {
      key: 'sign-in:admin@jcsoftdev.com',
      maxRequests: 5,
      windowSeconds: 3600,
    });
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(4);
  });

  it('allows up to maxRequests (5th request is still allowed)', async () => {
    const valkey = inMemoryValkey();
    const opts = {
      key: 'sign-in:admin@jcsoftdev.com',
      maxRequests: 5,
      windowSeconds: 3600,
    };
    let result: RateLimitResult = { allowed: false, remaining: 0 };
    for (let i = 0; i < 5; i++) {
      result = await checkRateLimit(valkey, opts);
    }
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(0);
  });

  it('blocks the 6th request within the window (returns allowed=false)', async () => {
    const valkey = inMemoryValkey();
    const opts = {
      key: 'sign-in:admin@jcsoftdev.com',
      maxRequests: 5,
      windowSeconds: 3600,
    };
    for (let i = 0; i < 5; i++) {
      await checkRateLimit(valkey, opts);
    }
    const result = await checkRateLimit(valkey, opts);
    expect(result.allowed).toBe(false);
    expect(result.remaining).toBe(0);
    expect(result.retryAfter).toBeGreaterThan(0);
  });

  it('returns retryAfter on blocked requests', async () => {
    const valkey = inMemoryValkey();
    const opts = {
      key: 'rl:test',
      maxRequests: 1,
      windowSeconds: 60,
    };
    await checkRateLimit(valkey, opts); // first — allowed
    const result = await checkRateLimit(valkey, opts); // second — blocked
    expect(result.allowed).toBe(false);
    expect(typeof result.retryAfter).toBe('number');
    expect(result.retryAfter).toBeGreaterThan(0);
    expect(result.retryAfter).toBeLessThanOrEqual(60);
  });

  it('uses separate counters for different keys', async () => {
    const valkey = inMemoryValkey();
    const opts1 = { key: 'rl:email:a@a.com', maxRequests: 1, windowSeconds: 3600 };
    const opts2 = { key: 'rl:email:b@b.com', maxRequests: 1, windowSeconds: 3600 };

    await checkRateLimit(valkey, opts1); // a: 1 (allowed)
    const resultA = await checkRateLimit(valkey, opts1); // a: 2 (blocked)
    const resultB = await checkRateLimit(valkey, opts2); // b: 1 (allowed)

    expect(resultA.allowed).toBe(false);
    expect(resultB.allowed).toBe(true);
  });

  it('starts the window with the first request', async () => {
    const valkey = inMemoryValkey();
    await checkRateLimit(valkey, { key: 'rl:window', maxRequests: 5, windowSeconds: 600 });
    expect(valkey.windows.get('rl:window')).toBe(600);
  });

  it('lets through no more than the limit when requests arrive together', async () => {
    const valkey = inMemoryValkey();
    const opts = { key: 'rl:burst', maxRequests: 3, windowSeconds: 60 };
    const results = await Promise.all(
      Array.from({ length: 20 }, () => checkRateLimit(valkey, opts))
    );
    expect(results.filter(({ allowed }) => allowed)).toHaveLength(3);
  });

  it('increments counter across multiple calls in same window', async () => {
    const valkey = inMemoryValkey();
    const opts = { key: 'rl:counter', maxRequests: 10, windowSeconds: 60 };
    for (let i = 1; i <= 3; i++) {
      const result = await checkRateLimit(valkey, opts);
      expect(result.remaining).toBe(10 - i);
    }
  });
});
