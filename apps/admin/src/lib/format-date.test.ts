import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('calendar dates', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv('TZ', 'America/Lima');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('keeps the month of a first-of-month date west of Greenwich', async () => {
    const { formatMonth } = await import('./format-date.js');
    expect(formatMonth('2024-01-01')).toBe('Jan 2024');
  });

  it('shows an open period as ongoing', async () => {
    const { formatPeriod } = await import('./format-date.js');
    expect(formatPeriod('2023-01-01', null)).toBe('Jan 2023 – Present');
    expect(formatPeriod('2022-06-01', '2023-06-01')).toBe('Jun 2022 – Jun 2023');
  });
});
