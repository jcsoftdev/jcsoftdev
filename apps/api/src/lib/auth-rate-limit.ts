import type { Context, MiddlewareHandler } from 'hono';
import { z } from 'zod';
import { PASSWORD_RESET_REQUEST_PATH, PASSWORD_SIGN_IN_PATH } from './auth-paths.js';
import { log } from './logger.js';
import { normalizeEmail } from './normalize-email.js';
import { checkRateLimit } from './rate-limit.js';
import type { ValkeyClient } from './valkey.js';

interface Allowance {
  maxRequests: number;
  windowSeconds: number;
}

interface AuthRateLimitRule {
  name: string;
  path: string;
  body: z.ZodType<{ email: string }>;
  perIp: Allowance;
  perEmail: Allowance;
}

const FIFTEEN_MINUTES = 15 * 60;
const ONE_HOUR = 60 * 60;

const LONGEST_EMAIL = 254;
const RESET_PAGE_PATH = '/reset-password';

const signInBody = z.object({
  email: z.string().transform(normalizeEmail).pipe(z.email().max(LONGEST_EMAIL)),
});
const resetRequestBody = signInBody.extend({
  redirectTo: z.url().refine((url) => new URL(url).pathname === RESET_PAGE_PATH),
});

const RULES: AuthRateLimitRule[] = [
  {
    name: 'sign-in',
    path: PASSWORD_SIGN_IN_PATH,
    body: signInBody,
    perIp: { maxRequests: 10, windowSeconds: FIFTEEN_MINUTES },
    perEmail: { maxRequests: 100, windowSeconds: ONE_HOUR },
  },
  {
    name: 'password-reset',
    path: PASSWORD_RESET_REQUEST_PATH,
    body: resetRequestBody,
    perIp: { maxRequests: 5, windowSeconds: ONE_HOUR },
    perEmail: { maxRequests: 30, windowSeconds: ONE_HOUR },
  },
];

function clientIp(c: Context): string {
  const addedByTraefik = c.req.header('X-Forwarded-For')?.split(',').at(-1)?.trim();
  return addedByTraefik || 'unknown';
}

function isJson(c: Context): boolean {
  return /^application\/json\b/i.test(c.req.header('Content-Type') ?? '');
}

async function emailInBody(c: Context, body: AuthRateLimitRule['body']): Promise<string | null> {
  const sent: unknown = await c.req.raw
    .clone()
    .json()
    .catch(() => null);
  return body.safeParse(sent).data?.email ?? null;
}

async function isOverLimit(
  valkey: ValkeyClient,
  rule: AuthRateLimitRule,
  ip: string,
  email: string
): Promise<boolean> {
  const byIp = await checkRateLimit(valkey, { key: `${rule.name}:ip:${ip}`, ...rule.perIp });
  if (!byIp.allowed) return true;
  const byEmail = await checkRateLimit(valkey, {
    key: `${rule.name}:email:${email}`,
    ...rule.perEmail,
  });
  return !byEmail.allowed;
}

export function authRateLimit(valkey: ValkeyClient | undefined): MiddlewareHandler {
  return async (c, next) => {
    const rule = RULES.find(({ path }) => c.req.path.startsWith(path));
    if (!valkey || !rule || c.req.method !== 'POST') return next();

    if (!isJson(c)) return c.json({ error: 'Send the request as JSON.' }, 415);
    const email = await emailInBody(c, rule.body);
    if (!email) return c.json({ error: 'That request is not valid.' }, 400);

    const refused = await isOverLimit(valkey, rule, clientIp(c), email).catch((err) => {
      log.error('auth.ratelimit_unavailable', { rule: rule.name, err });
      return null;
    });
    if (refused === null) return c.json({ error: 'Sign-in is unavailable. Try again soon.' }, 503);
    if (refused) return c.json({ error: 'Too many attempts. Try again later.' }, 429);
    return next();
  };
}
