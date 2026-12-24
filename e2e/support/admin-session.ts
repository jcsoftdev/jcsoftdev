import { randomUUID } from 'node:crypto';
import { connect } from 'node:net';
import type { APIRequestContext, Page } from '@playwright/test';

const ADMIN_URL = process.env.ADMIN_URL ?? 'http://localhost:5173';
const API_URL = process.env.API_URL ?? 'http://localhost:3000';
const VALKEY_URL = process.env.VALKEY_URL ?? 'redis://localhost:6379';

export const ADMIN_EMAIL = process.env.TEST_ADMIN_EMAIL ?? 'hello@jcsoftdev.com';

type Cookies = Awaited<ReturnType<ReturnType<Page['context']>['cookies']>>;

let chosenPassword: string | null = null;
let sessionCookies: Cookies | null = null;

function valkey(...parts: string[]): Promise<string> {
  const { hostname, port } = new URL(VALKEY_URL);
  const command = parts.map((part) => `$${Buffer.byteLength(part)}\r\n${part}\r\n`).join('');

  return new Promise((resolve, reject) => {
    const socket = connect(Number(port || 6379), hostname);
    socket.once('error', reject);
    socket.once('data', (reply) => {
      socket.end();
      resolve(reply.toString());
    });
    socket.write(`*${parts.length}\r\n${command}`);
  });
}

async function forgetEarlierAttempts(): Promise<void> {
  const counters = ['sign-in', 'password-reset'].flatMap((name) => [
    `${name}:ip:unknown`,
    `${name}:email:${ADMIN_EMAIL}`,
  ]);
  await valkey('DEL', ...counters);
}

async function issuedLinkToken(request: APIRequestContext): Promise<string> {
  await request.post(`${API_URL}/auth/request-password-reset`, {
    data: { email: ADMIN_EMAIL, redirectTo: `${ADMIN_URL}/reset-password` },
    headers: { Origin: ADMIN_URL },
  });
  const issued = await valkey('KEYS', 'verification:reset-password:*');
  const token = issued.match(/reset-password:([A-Za-z0-9]+)/)?.[1];
  if (!token) throw new Error(`The API issued no password link for ${ADMIN_EMAIL}`);
  return token;
}

export async function chooseAdminPassword(page: Page): Promise<string> {
  if (chosenPassword) return chosenPassword;
  await forgetEarlierAttempts();
  const password = randomUUID();

  await page.goto(`${ADMIN_URL}/reset-password?token=${await issuedLinkToken(page.request)}`);
  await page.getByLabel('New password').fill(password);
  await page.getByRole('button', { name: 'Save password' }).click();
  await page.waitForURL(/\/login/);

  chosenPassword = password;
  return password;
}

export async function signInAsAdmin(page: Page): Promise<void> {
  if (sessionCookies) {
    await page.context().addCookies(sessionCookies);
    return;
  }
  const password = await chooseAdminPassword(page);
  await page.goto(`${ADMIN_URL}/login`);
  await page.getByLabel('Email').fill(ADMIN_EMAIL);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL(`${ADMIN_URL}/dashboard`);
  sessionCookies = await page.context().cookies();
}
