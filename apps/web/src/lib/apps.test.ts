import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { APP_GROUPS, SCREENSHOT_WIDTHS, screenshotPath } from './apps';

const PUBLIC_FOLDER = join(import.meta.dirname, '../../public');
const apps = APP_GROUPS.flatMap((group) => group.apps);

describe('APP_GROUPS', () => {
  it.each(apps)('$name has a screenshot at every width', (app) => {
    for (const width of SCREENSHOT_WIDTHS) {
      expect(existsSync(join(PUBLIC_FOLDER, screenshotPath(app, width)))).toBe(true);
    }
  });

  it.each(apps)('$name links to a secure address', ({ url }) => {
    expect(new URL(url).protocol).toBe('https:');
  });

  it('lists each app once', () => {
    expect(new Set(apps.map(({ url }) => url)).size).toBe(apps.length);
  });
});
