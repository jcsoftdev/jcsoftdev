import { describe, expect, it } from 'vitest';
import { createApp } from './app.js';
import { createAuthInstance } from './lib/auth-config.js';
import type { ValkeyClient } from './lib/valkey.js';
import { partialMock } from './test/support.js';

const API_URL = 'http://localhost:3000';
const ADMIN_URL = 'http://localhost:5173';
const OWNER = { email: 'owner@example.com', name: 'Owner' };

function inMemoryValkey(): ValkeyClient {
  const store = new Map<string, string>();
  return partialMock<ValkeyClient>({
    get: async (key: string) => store.get(key) ?? null,
    set: async (key: string, value: string) => {
      store.set(key, value);
      return 'OK';
    },
    del: async (key: string) => Number(store.delete(key)),
  });
}

async function appWithOwner() {
  const sentLinks: string[] = [];
  const valkey = inMemoryValkey();
  const auth = createAuthInstance({
    betterAuthSecret: 'a'.repeat(32),
    betterAuthUrl: API_URL,
    cookieDomain: undefined,
    nodeEnv: 'test',
    corsOrigins: [ADMIN_URL],
    adminEmails: [OWNER.email],
    resendFromEmail: 'noreply@example.com',
    sendMagicLinkEmail: async ({ url }) => {
      sentLinks.push(url);
    },
    valkeyClient: valkey,
  });
  const context = await auth.$context;
  await context.internalAdapter.createUser({ ...OWNER, emailVerified: false });

  const app = createApp({ corsOrigins: [ADMIN_URL], authHandler: auth.handler, valkey });
  const requestLink = (email = OWNER.email) =>
    app.request(`${API_URL}/auth/sign-in/magic-link`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: ADMIN_URL },
      body: JSON.stringify({ email, callbackURL: `${ADMIN_URL}/dashboard` }),
    });
  return { app, requestLink, sentLinks };
}

describe('magic-link sign-in', () => {
  it('takes the owner from the emailed link to the admin with a session', async () => {
    const { app, requestLink, sentLinks } = await appWithOwner();

    expect((await requestLink()).status).toBe(200);
    const [link] = sentLinks;
    expect(link).toMatch(new RegExp(`^${API_URL}/auth/magic-link/verify`));

    const verified = await app.request(link as string);
    expect(verified.status).toBe(302);
    expect(verified.headers.get('location')).toBe(`${ADMIN_URL}/dashboard`);

    const cookie = verified.headers
      .getSetCookie()
      .map((value) => value.split(';')[0])
      .join('; ');
    const session = await app.request(`${API_URL}/auth/get-session`, { headers: { cookie } });
    expect(await session.json()).toMatchObject({ user: { email: OWNER.email } });
  });

  it('emails nobody outside the admin list, and answers as if it had', async () => {
    const { requestLink, sentLinks } = await appWithOwner();

    expect((await requestLink('stranger@example.com')).status).toBe(200);
    expect(sentLinks).toHaveLength(0);
  });

  it('refuses the sixth link for the same email, however it is spelled', async () => {
    const { requestLink, sentLinks } = await appWithOwner();

    for (let request = 0; request < 5; request++) await requestLink();
    const refused = await requestLink(OWNER.email.toUpperCase());

    expect(refused.status).toBe(429);
    expect(sentLinks).toHaveLength(5);
  });
});
