import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { createApp } from './app.js';
import { createAuthInstance } from './lib/auth-config.js';
import { inMemoryValkey } from './test/in-memory-valkey.js';

const API_URL = 'http://localhost:3000';
const ADMIN_URL = 'http://localhost:5173';
const RESET_PAGE = `${ADMIN_URL}/reset-password`;
const OWNER = { email: 'owner@example.com', name: 'Owner' };
const FORMER_ADMIN = { email: 'former@example.com', name: 'Former' };
const PASSWORD = 'correct horse battery';
const NEW_PASSWORD = 'staple correct horse';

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
    sendPasswordResetEmail: async ({ url }) => {
      sentLinks.push(url);
    },
    valkeyClient: valkey,
  });
  const context = await auth.$context;
  const owner = await context.internalAdapter.createUser({ ...OWNER, emailVerified: false });
  const ownerAccounts = () => context.internalAdapter.findAccounts(owner.id);
  await context.internalAdapter.createUser({ ...FORMER_ADMIN, emailVerified: false });

  const app = createApp({ corsOrigins: [ADMIN_URL], authHandler: auth.handler, valkey });
  const post = (path: string, body: Record<string, unknown>, headers = {}) =>
    app.request(`${API_URL}/auth${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: ADMIN_URL, ...headers },
      body: JSON.stringify(body),
    });

  const requestReset = (email = OWNER.email) =>
    post('/request-password-reset', { email, redirectTo: RESET_PAGE });
  const signIn = (password: string, email = OWNER.email, headers = {}) =>
    post('/sign-in/email', { email, password }, headers);
  const openLatestLink = async () => {
    const opened = await app.request(sentLinks.at(-1) as string);
    return new URL(opened.headers.get('location') as string);
  };
  const choosePassword = async (newPassword: string) => {
    await requestReset();
    const token = (await openLatestLink()).searchParams.get('token');
    return { token, response: await post('/reset-password', { token, newPassword }) };
  };
  const sessionOf = async (signedIn: Response) => {
    const cookie = signedIn.headers
      .getSetCookie()
      .map((value) => value.split(';')[0])
      .join('; ');
    const session = await app.request(`${API_URL}/auth/get-session?disableCookieCache=true`, {
      headers: { cookie },
    });
    return session.json();
  };

  return {
    app,
    post,
    requestReset,
    signIn,
    openLatestLink,
    choosePassword,
    sessionOf,
    ownerAccounts,
    sentLinks,
  };
}

describe('password sign-in', () => {
  it('lets the owner choose a first password from the emailed link and sign in with it', async () => {
    const { requestReset, openLatestLink, choosePassword, signIn, sessionOf } =
      await appWithOwner();

    expect((await requestReset()).status).toBe(200);
    const page = await openLatestLink();
    expect(`${page.origin}${page.pathname}`).toBe(RESET_PAGE);

    expect((await choosePassword(PASSWORD)).response.status).toBe(200);
    const signedIn = await signIn(PASSWORD);
    expect(signedIn.status).toBe(200);
    expect(await sessionOf(signedIn)).toMatchObject({ user: { email: OWNER.email } });
  });

  it('stores the password under an id that fits the uuid column', async () => {
    const { choosePassword, ownerAccounts } = await appWithOwner();
    await choosePassword(PASSWORD);

    const [account] = await ownerAccounts();
    expect(z.uuid().safeParse(account?.id).success).toBe(true);
    expect(account?.password).not.toContain(PASSWORD);
  });

  it('refuses a wrong password and an unknown email with the same answer', async () => {
    const { choosePassword, signIn } = await appWithOwner();
    await choosePassword(PASSWORD);

    const wrongPassword = await signIn('not the password');
    const unknownEmail = await signIn(PASSWORD, 'stranger@example.com');

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(await wrongPassword.json()).toEqual(await unknownEmail.json());
  });

  it('refuses sign-up', async () => {
    const { post, signIn } = await appWithOwner();

    const signUp = await post('/sign-up/email', {
      name: 'Stranger',
      email: 'stranger@example.com',
      password: PASSWORD,
    });

    expect(signUp.status).toBe(400);
    expect((await signIn(PASSWORD, 'stranger@example.com')).status).toBe(401);
  });

  it('refuses a password shorter than twelve characters', async () => {
    const { choosePassword } = await appWithOwner();

    expect((await choosePassword('elevenchars')).response.status).toBe(400);
  });

  it('accepts each link once', async () => {
    const { choosePassword, post, signIn } = await appWithOwner();
    const { token } = await choosePassword(PASSWORD);

    const reused = await post('/reset-password', { token, newPassword: NEW_PASSWORD });

    expect(reused.status).toBe(400);
    expect((await signIn(NEW_PASSWORD)).status).toBe(401);
  });

  it('ends open sessions when the password changes', async () => {
    const { choosePassword, signIn, sessionOf } = await appWithOwner();
    await choosePassword(PASSWORD);
    const signedIn = await signIn(PASSWORD);

    await choosePassword(NEW_PASSWORD);

    expect(await sessionOf(signedIn)).toBeNull();
    expect((await signIn(PASSWORD)).status).toBe(401);
  });

  it.each([
    FORMER_ADMIN.email,
    'stranger@example.com',
  ])('emails no link to %s, and answers as if it had', async (email) => {
    const { requestReset, sentLinks } = await appWithOwner();

    expect((await requestReset(email)).status).toBe(200);
    expect(sentLinks).toHaveLength(0);
  });
});

describe('sign-in limits', () => {
  it('refuses the eleventh attempt from one address, even with the right password', async () => {
    const { choosePassword, signIn } = await appWithOwner();
    await choosePassword(PASSWORD);

    for (let attempt = 0; attempt < 10; attempt++) await signIn('not the password');

    expect((await signIn(PASSWORD)).status).toBe(429);
  });

  it('counts one address however the client dresses up its headers', async () => {
    const { signIn } = await appWithOwner();
    const signInClaiming = (claimed: number) =>
      signIn('not the password', OWNER.email, {
        'CF-Connecting-IP': `10.0.0.${claimed}`,
        'X-Real-IP': `10.0.0.${claimed}`,
        'X-Forwarded-For': `10.0.0.${claimed}, 203.0.113.7`,
      });

    const answers = await Promise.all(Array.from({ length: 11 }, (_, i) => signInClaiming(i)));

    expect(answers.filter(({ status }) => status === 429)).toHaveLength(1);
  });

  it('refuses the hundred-and-first attempt on one email from changing addresses', async () => {
    const { signIn } = await appWithOwner();
    const signInFrom = (address: number) =>
      signIn('not the password', OWNER.email, { 'X-Forwarded-For': `10.0.0.${address}` });

    const answers = await Promise.all(Array.from({ length: 101 }, (_, i) => signInFrom(i)));

    expect(answers.filter(({ status }) => status === 429)).toHaveLength(1);
  });

  it('refuses the sixth link for the same email, however it is spelled', async () => {
    const { requestReset, sentLinks } = await appWithOwner();

    for (let request = 0; request < 5; request++) await requestReset();
    const refused = await requestReset(OWNER.email.toUpperCase());

    expect(refused.status).toBe(429);
    expect(sentLinks).toHaveLength(5);
  });

  it('refuses a sign-in it cannot count', async () => {
    const { app } = await appWithOwner();

    const form = await app.request(`${API_URL}/auth/sign-in/email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: ADMIN_URL },
      body: new URLSearchParams({ email: OWNER.email, password: PASSWORD }).toString(),
    });

    expect(form.status).toBe(415);
  });
});
