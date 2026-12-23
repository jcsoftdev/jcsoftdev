/**
 * E2E — web-shell happy-path flow
 *
 * Tests the web shell structure: hero CTAs + site header navigation +
 * active-link state.
 *
 * The portfolio content lives on `/` itself and the persistent chrome is a
 * plain top bar (apps/web/src/components/SiteHeader.astro).
 *
 * Scenarios covered:
 *   1. Home page renders the hero heading "Juan Carlos Valencia"
 *   2. "View selected work" CTA is visible with href="#work"
 *   3. "Read the résumé" CTA is visible with href="/resume"
 *   4. Clicking "View selected work" jumps to the #work in-page anchor
 *   5. Clicking "Read the résumé" navigates to /resume
 *   6. Site header (brand + "Writing"/"Résumé" links) is visible on /, /blog, /resume
 *   7. site header active-link: /blog sets aria-current="page" on "Writing"
 *   8. site header active-link: /resume sets aria-current="page" on "Résumé"
 *   9. site header active-link: / has no aria-current="page" on either route link
 *
 * Prerequisites (all must be running):
 *   - Web → http://localhost:4321
 *
 * These specs are dev-only and NOT blocking in CI (continue-on-error: true in e2e job).
 * Run with: pnpm exec playwright test e2e/web-shell.spec.ts
 *
 * Seed data is NOT required — these tests exercise the shell structure only,
 * not portfolio content or blog posts.
 */

import { expect, test } from '@playwright/test';

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

const WEB_URL = process.env.WEB_URL ?? 'http://localhost:4321';

const HEADER_SELECTOR = 'header[data-site-chrome]';

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

test.describe('web-shell E2E', () => {
  test.describe.configure({ mode: 'serial' });

  // ── 1. Hero — heading and CTAs ─────────────────────────────────────

  test('1 — home page renders the hero heading "Juan Carlos Valencia"', async ({ page }) => {
    await page.goto(`${WEB_URL}/`);

    await expect(page.getByRole('heading', { name: /juan carlos valencia/i })).toBeVisible({
      timeout: 15_000,
    });
  });

  test('2 — "View selected work" CTA is visible with href="#work"', async ({ page }) => {
    await page.goto(`${WEB_URL}/`);

    const workCta = page.getByRole('link', { name: /view selected work/i });
    await expect(workCta).toBeVisible({ timeout: 15_000 });
    await expect(workCta).toHaveAttribute('href', '#work');
  });

  test('3 — "Read the résumé" CTA is visible with href="/resume"', async ({ page }) => {
    await page.goto(`${WEB_URL}/`);

    const resumeCta = page.getByRole('link', { name: /read the résumé/i });
    await expect(resumeCta).toBeVisible({ timeout: 15_000 });
    await expect(resumeCta).toHaveAttribute('href', '/resume');
  });

  // ── 2. CTA navigation ────────────────────────────────────────────────────

  test('4 — clicking "View selected work" jumps to the #work section', async ({ page }) => {
    await page.goto(`${WEB_URL}/`);
    const workCta = page.getByRole('link', { name: /view selected work/i });
    await expect(workCta).toBeVisible({ timeout: 15_000 });
    await workCta.click();
    await expect(page).toHaveURL(/#work$/);
    await expect(page.locator('#work')).toBeVisible();
  });

  test('5 — clicking "Read the résumé" navigates to /resume', async ({ page }) => {
    await page.goto(`${WEB_URL}/`);
    const resumeCta = page.getByRole('link', { name: /read the résumé/i });
    await expect(resumeCta).toBeVisible({ timeout: 15_000 });
    await resumeCta.click();
    await page.waitForURL(`${WEB_URL}/resume`, { timeout: 10_000 });
    expect(page.url()).toContain('/resume');
  });

  // ── 3. site header across pages ─────────────────────────────────────────────

  test('6 — site header is visible on the home page (/, /blog, /resume)', async ({ page }) => {
    await page.goto(`${WEB_URL}/`);

    const header = page.locator(HEADER_SELECTOR);
    await expect(header).toBeVisible({ timeout: 15_000 });

    // Brand link's accessible name comes from aria-label="jcsoftdev — home"
    await expect(header.getByRole('link', { name: 'jcsoftdev — home' })).toBeVisible();
    await expect(header.getByRole('link', { name: 'Writing' })).toBeVisible();
    await expect(header.getByRole('link', { name: 'Résumé' })).toBeVisible();
  });

  test('7 — site header is visible on /blog', async ({ page }) => {
    await page.goto(`${WEB_URL}/blog`);

    const header = page.locator(HEADER_SELECTOR);
    await expect(header).toBeVisible({ timeout: 15_000 });
    await expect(header.getByRole('link', { name: 'jcsoftdev — home' })).toBeVisible();
    await expect(header.getByRole('link', { name: 'Writing' })).toBeVisible();
    await expect(header.getByRole('link', { name: 'Résumé' })).toBeVisible();
  });

  test('8 — site header is visible on /resume', async ({ page }) => {
    await page.goto(`${WEB_URL}/resume`);

    const header = page.locator(HEADER_SELECTOR);
    await expect(header).toBeVisible({ timeout: 15_000 });
    await expect(header.getByRole('link', { name: 'jcsoftdev — home' })).toBeVisible();
    await expect(header.getByRole('link', { name: 'Writing' })).toBeVisible();
    await expect(header.getByRole('link', { name: 'Résumé' })).toBeVisible();
  });

  // ── 4. site header active-link state ────────────────────────────────────────

  test('9 — /blog: "Writing" has aria-current="page", "Résumé" does not', async ({ page }) => {
    await page.goto(`${WEB_URL}/blog`);

    const header = page.locator(HEADER_SELECTOR);
    const writingLink = header.locator('a[href="/blog"]');
    const resumeLink = header.locator('a[href="/resume"]');

    await expect(writingLink).toBeVisible({ timeout: 15_000 });
    await expect(writingLink).toHaveAttribute('aria-current', 'page');
    await expect(resumeLink).not.toHaveAttribute('aria-current', 'page');
  });

  test('10 — /resume: "Résumé" has aria-current="page", "Writing" does not', async ({ page }) => {
    await page.goto(`${WEB_URL}/resume`);

    const header = page.locator(HEADER_SELECTOR);
    const writingLink = header.locator('a[href="/blog"]');
    const resumeLink = header.locator('a[href="/resume"]');

    await expect(resumeLink).toBeVisible({ timeout: 15_000 });
    await expect(resumeLink).toHaveAttribute('aria-current', 'page');
    await expect(writingLink).not.toHaveAttribute('aria-current', 'page');
  });

  test('11 — /: neither "Writing" nor "Résumé" has aria-current="page"', async ({ page }) => {
    await page.goto(`${WEB_URL}/`);

    const header = page.locator(HEADER_SELECTOR);
    const writingLink = header.locator('a[href="/blog"]');
    const resumeLink = header.locator('a[href="/resume"]');

    await expect(writingLink).toBeVisible({ timeout: 15_000 });
    await expect(writingLink).not.toHaveAttribute('aria-current', 'page');
    await expect(resumeLink).not.toHaveAttribute('aria-current', 'page');
  });
});
