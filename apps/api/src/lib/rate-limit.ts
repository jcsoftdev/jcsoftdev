/**
 * Rate limiter — Phase 4
 *
 * Fixed-window rate limiter backed by Valkey.
 */

import type { ValkeyClient } from './valkey.js';

export interface RateLimitOptions {
  /** The Valkey key for this rate-limit bucket (include email/IP in the key) */
  key: string;
  /** Maximum number of requests allowed within the window */
  maxRequests: number;
  /** Window duration in seconds */
  windowSeconds: number;
}

export interface RateLimitResult {
  /** Whether the request is allowed */
  allowed: boolean;
  /** Remaining requests in the current window */
  remaining: number;
  /** Seconds until the window resets (only meaningful when allowed=false) */
  retryAfter?: number;
}

/**
 * Check and increment a rate-limit counter in Valkey.
 *
 * @param valkey  ValkeyClient instance
 * @param options Rate-limit options
 * @returns       RateLimitResult — caller checks `allowed` and acts accordingly
 */
export async function checkRateLimit(
  valkey: Pick<ValkeyClient, 'increment'>,
  options: RateLimitOptions
): Promise<RateLimitResult> {
  const { key, maxRequests, windowSeconds } = options;

  const count = await valkey.increment(key, windowSeconds);

  if (count > maxRequests) {
    return { allowed: false, remaining: 0, retryAfter: windowSeconds };
  }

  return {
    allowed: true,
    remaining: maxRequests - count,
  };
}
