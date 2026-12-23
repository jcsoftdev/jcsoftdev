import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import SiteHeader from './SiteHeader.astro';

async function renderAt(path: string): Promise<string> {
  const container = await AstroContainer.create();
  return container.renderToString(SiteHeader, {
    request: new Request(`https://example.com${path}`),
  });
}

function currentLinks(html: string): string[] {
  return [...html.matchAll(/<a[^>]*aria-current="page"[^>]*>\s*([^<]+?)\s*<\/a>/g)].map(
    ([, label]) => label ?? ''
  );
}

describe('SiteHeader', () => {
  it('links every destination of the site', async () => {
    const html = await renderAt('/');
    for (const href of ['/', '/#work', '/#experience', '/blog', '/resume', '#contact']) {
      expect(html).toContain(`href="${href}"`);
    }
  });

  it.each([
    ['/resume', ['Résumé']],
    ['/blog', ['Writing']],
    ['/blog/some-post', ['Writing']],
    ['/', []],
  ])('marks the current page at %s', async (path, expected) => {
    expect(currentLinks(await renderAt(path))).toEqual(expected);
  });
});
