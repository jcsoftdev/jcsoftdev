import { beforeEach, describe, expect, it, vi } from 'vitest';

const client = vi.hoisted(() => ({
  signIn: { email: vi.fn() },
  requestPasswordReset: vi.fn(),
  resetPassword: vi.fn(),
  getSession: vi.fn(),
  signOut: vi.fn(),
}));
const { createAuthClient } = vi.hoisted(() => ({ createAuthClient: vi.fn() }));

vi.mock('better-auth/client', () => ({ createAuthClient }));

const CREDENTIALS = { email: 'admin@example.com', password: 'correct horse battery' };

describe('auth client', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    createAuthClient.mockReturnValue(client);
  });

  it('talks to the API under /auth', async () => {
    vi.stubEnv('VITE_API_URL', 'https://api.example.com');
    await import('./auth.js');
    vi.unstubAllEnvs();

    expect(createAuthClient).toHaveBeenCalledWith(
      expect.objectContaining({ baseURL: 'https://api.example.com', basePath: '/auth' })
    );
  });

  it('signs in with the given credentials', async () => {
    client.signIn.email.mockResolvedValue({ data: {}, error: null });
    const { signIn } = await import('./auth.js');

    await expect(signIn(CREDENTIALS)).resolves.toBeUndefined();
    expect(client.signIn.email).toHaveBeenCalledWith(CREDENTIALS);
  });

  it.each([
    [{ status: 401, code: 'INVALID_EMAIL_OR_PASSWORD' }, /do not match/],
    [{ status: 429 }, /too many attempts/i],
    [{ status: 500 }, /on our side/],
  ])('explains the refusal %j', async (error, message) => {
    client.signIn.email.mockResolvedValue({ data: null, error });
    const { signIn } = await import('./auth.js');

    await expect(signIn(CREDENTIALS)).rejects.toThrow(message);
  });

  it('asks for a link that comes back to this admin', async () => {
    client.requestPasswordReset.mockResolvedValue({ data: {}, error: null });
    const { emailPasswordLink } = await import('./auth.js');

    await emailPasswordLink('admin@example.com');

    expect(client.requestPasswordReset).toHaveBeenCalledWith({
      email: 'admin@example.com',
      redirectTo: `${window.location.origin}/reset-password`,
    });
  });

  it('explains that a used link no longer works', async () => {
    client.resetPassword.mockResolvedValue({ data: null, error: { code: 'INVALID_TOKEN' } });
    const { choosePassword } = await import('./auth.js');

    await expect(
      choosePassword({ token: 'used', newPassword: CREDENTIALS.password })
    ).rejects.toThrow(/already used/);
  });
});
