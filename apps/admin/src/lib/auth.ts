import { createAuthClient } from 'better-auth/client';
import { resolveApiUrl } from './api.js';

const authClient = createAuthClient({
  baseURL: resolveApiUrl(),
  basePath: '/auth',
  fetchOptions: {
    credentials: 'include',
  },
});

export interface SessionUser {
  id: string;
  email: string;
  name?: string;
}

export interface Session {
  user: SessionUser;
  session: { id: string; [key: string]: unknown };
}

interface AuthFailure {
  code?: string | undefined;
  status?: number;
}

interface AuthResult {
  error: AuthFailure | null;
}

const COPY_BY_CODE: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: 'That email and password do not match.',
  INVALID_TOKEN: 'This link has expired or was already used. Ask for a new one.',
  PASSWORD_TOO_SHORT: 'Use at least 12 characters.',
};

const TOO_MANY_REQUESTS = 429;

function describeFailure({ code, status }: AuthFailure): string {
  if (status === TOO_MANY_REQUESTS) return 'Too many attempts. Wait 15 minutes and try again.';
  return COPY_BY_CODE[code ?? ''] ?? 'Something went wrong on our side. Try again in a moment.';
}

async function assertAccepted(request: Promise<AuthResult>): Promise<void> {
  const { error } = await request;
  if (error) throw new Error(describeFailure(error));
}

export async function signIn(credentials: { email: string; password: string }): Promise<void> {
  await assertAccepted(authClient.signIn.email(credentials));
}

export async function emailPasswordLink(email: string): Promise<void> {
  const redirectTo = new URL('/reset-password', window.location.origin).href;
  await assertAccepted(authClient.requestPasswordReset({ email, redirectTo }));
}

export async function choosePassword(input: { newPassword: string; token: string }): Promise<void> {
  await assertAccepted(authClient.resetPassword(input));
}

export async function getSession(): Promise<Session | null> {
  const result = await authClient.getSession();
  if (result.error || !result.data) {
    return null;
  }
  return result.data as Session;
}

export async function signOut() {
  return authClient.signOut();
}
