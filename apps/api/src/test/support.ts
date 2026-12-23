import type { MiddlewareHandler } from 'hono';

export type ErrorBody = { error: string };

export function partialMock<T>(partial: unknown): T {
  return partial as T;
}

export function withContextVars(vars: Record<string, unknown>): MiddlewareHandler {
  return async (c, next) => {
    for (const [key, value] of Object.entries(vars)) c.set(key, value);
    await next();
  };
}
