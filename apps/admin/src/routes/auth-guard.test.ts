/**
 * Tests for the auth guard — imports the real beforeLoad from _auth.tsx
 * instead of reimplementing its logic inline.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockGetSession = vi.fn();
vi.mock('../lib/auth.js', () => ({
  getSession: mockGetSession,
  requestMagicLink: vi.fn(),
  signOut: vi.fn(),
}));

async function runGuard() {
  const { Route } = await import('./_auth.js');
  const { beforeLoad } = Route.options;
  if (!beforeLoad) throw new Error('_auth route has no beforeLoad');
  return beforeLoad({} as never);
}

describe('_auth beforeLoad guard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('throws redirect to /login when session is null', async () => {
    mockGetSession.mockResolvedValue(null);
    await expect(runGuard()).rejects.toMatchObject({
      options: { to: '/login' },
    });
  });

  it('returns session data when session is valid', async () => {
    const sessionData = {
      user: { email: 'admin@example.com', id: '1' },
      session: { id: 'sess1' },
    };
    mockGetSession.mockResolvedValue(sessionData);
    const result = await runGuard();
    expect(result).toEqual({ session: sessionData });
  });

  it('does not throw when session exists', async () => {
    mockGetSession.mockResolvedValue({
      user: { email: 'admin@example.com', id: '1' },
      session: { id: 'sess1' },
    });
    await expect(runGuard()).resolves.toBeDefined();
  });
});
