import type { ValkeyClient } from './valkey.js';

export interface PasswordChanges {
  record(userId: string): Promise<void>;
  happenedSince(session: SignedInSession): Promise<boolean>;
}

interface SignedInSession {
  userId: string;
  createdAt: Date | string;
}

const changedAtKey = (userId: string) => `password-changed-at:${userId}`;

export function trackPasswordChanges(valkey: Pick<ValkeyClient, 'get' | 'set'>): PasswordChanges {
  return {
    async record(userId) {
      await valkey.set(changedAtKey(userId), new Date().toISOString());
    },
    async happenedSince({ userId, createdAt }) {
      const changedAt = await valkey.get(changedAtKey(userId));
      return changedAt !== null && new Date(createdAt) < new Date(changedAt);
    },
  };
}
