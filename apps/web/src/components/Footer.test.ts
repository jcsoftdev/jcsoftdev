import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import { AUTHOR_EMAIL, AUTHOR_GITHUB, AUTHOR_LINKEDIN } from '../lib/seo';
import Footer from './Footer.astro';

async function render(): Promise<string> {
  const container = await AstroContainer.create();
  return container.renderToString(Footer);
}

describe('Footer', () => {
  it('is the contact target of every page', async () => {
    expect(await render()).toContain('id="contact"');
  });

  it('offers the public address as a link and as a copy button', async () => {
    const html = await render();
    expect(html).toContain(`href="mailto:${AUTHOR_EMAIL}"`);
    expect(html).toContain(`data-copy="${AUTHOR_EMAIL}"`);
  });

  it('links the public profiles', async () => {
    const html = await render();
    expect(html).toContain(`href="${AUTHOR_GITHUB}"`);
    expect(html).toContain(`href="${AUTHOR_LINKEDIN}"`);
  });

  it('renders the copyright with the current year', async () => {
    expect(await render()).toContain(`© ${new Date().getFullYear()}`);
  });
});
