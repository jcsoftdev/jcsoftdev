import { z } from 'zod';

export const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive(),

  // CORS
  CORS_ORIGINS: z
    .string()
    .min(1)
    .transform((value) =>
      value
        .split(',')
        .map((origin) => origin.trim())
        .filter((origin) => origin.length > 0)
    ),

  // Database
  DATABASE_URL: z.string().min(1), // pgBouncer (port 6432) — app queries
  DATABASE_DIRECT_URL: z.string().min(1), // direct Postgres (port 5432) — migrations only

  // Valkey (Redis-compatible) for sessions + MDX compile cache + rate limiting
  VALKEY_URL: z.string().min(1),

  // better-auth
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.string().min(1),
  COOKIE_DOMAIN: z.string().optional(), // undefined in dev, '.jcsoftdev.com' in prod

  // Admin authorization allowlist — comma-separated emails permitted to perform
  // admin mutations (requireAdmin). Sign-up is disabled; this is the allowlist
  // that gates who may write. Optional (defaults to empty = nobody, fail-closed).
  ADMIN_EMAILS: z
    .string()
    .optional()
    .transform((value) =>
      (value ?? '')
        .split(',')
        .map((email) => email.trim().toLowerCase())
        .filter((email) => email.length > 0)
    ),

  CLOUDFLARE_ACCOUNT_ID: z.string().min(1),
  CLOUDFLARE_EMAIL_TOKEN: z.string().min(1),
  EMAIL_FROM: z.email(),
  SIGN_IN_INBOX: z.email(),

  // MinIO (S3-compatible object storage)
  MINIO_ENDPOINT: z.string().min(1),
  MINIO_REGION: z.string().default('us-east-1'),
  MINIO_ACCESS_KEY: z.string().min(1),
  MINIO_SECRET_KEY: z.string().min(1),
  MINIO_BUCKET_MEDIA: z.string().default('posts-media'),
  MINIO_PUBLIC_URL: z.string().optional(), // signed-GET host swap when MinIO is behind a proxy
});

export type Env = z.infer<typeof EnvSchema>;

/**
 * Parse and export the validated environment.
 *
 * Fail-fast at startup: if any required var is missing or invalid, exit
 * immediately with a descriptive error listing the offending keys.
 *
 * Tests that import `EnvSchema` directly bypass this block because Vitest
 * sets VITEST=true, so they can test the schema without triggering process.exit.
 */
function parseEnv(): Env {
  const parsed = EnvSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error('Invalid environment variables:', z.treeifyError(parsed.error));
    process.exit(1);
  }
  return parsed.data;
}

// Skip singleton parse when running under Vitest so tests can import EnvSchema
// without triggering process.exit (the test file calls safeParse directly).
export const env: Env = process.env.VITEST
  ? ({} as Env) // placeholder — tests never use `env`, only `EnvSchema`
  : parseEnv();
