import { randomBytes } from 'node:crypto';
import { connect } from 'node:net';
import type { Page } from '@playwright/test';

const ADMIN_URL = process.env.ADMIN_URL ?? 'http://localhost:5173';
const API_URL = process.env.API_URL ?? 'http://localhost:3000';
const VALKEY_URL = process.env.VALKEY_URL ?? 'redis://localhost:6379';
const LINK_LIFETIME_SECONDS = 300;

export const ADMIN_EMAIL = process.env.TEST_ADMIN_EMAIL ?? 'hello@jcsoftdev.com';

function setInValkey(key: string, value: string, ttlSeconds: number): Promise<void> {
  const { hostname, port } = new URL(VALKEY_URL);
  const parts = ['SET', key, value, 'EX', String(ttlSeconds)];
  const command = parts.map((part) => `$${Buffer.byteLength(part)}\r\n${part}\r\n`).join('');

  return new Promise((resolve, reject) => {
    const socket = connect(Number(port || 6379), hostname);
    socket.once('error', reject);
    socket.once('data', (reply) => {
      socket.end();
      if (reply.toString().startsWith('+OK')) resolve();
      else reject(new Error(`Valkey refused the sign-in link: ${reply}`));
    });
    socket.write(`*${parts.length}\r\n${command}`);
  });
}

async function issueSignInToken(email: string): Promise<string> {
  const token = randomBytes(24).toString('hex');
  const now = new Date();
  const verification = {
    identifier: token,
    value: JSON.stringify({ email, attempt: 0 }),
    createdAt: now,
    updatedAt: now,
    expiresAt: new Date(now.getTime() + LINK_LIFETIME_SECONDS * 1000),
  };
  await setInValkey(`verification:${token}`, JSON.stringify(verification), LINK_LIFETIME_SECONDS);
  return token;
}

export async function signInAsAdmin(page: Page): Promise<void> {
  const link = new URL('/auth/magic-link/verify', API_URL);
  link.searchParams.set('token', await issueSignInToken(ADMIN_EMAIL));
  link.searchParams.set('callbackURL', `${ADMIN_URL}/dashboard`);

  await page.goto(link.href);
  await page.waitForURL(`${ADMIN_URL}/dashboard`);
}
