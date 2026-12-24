export const SITE_URL: string = import.meta.env.VITE_SITE_URL ?? 'https://jcsoftdev.com';

export function publicPostUrl(slug: string): string {
  return `${SITE_URL}/blog/${slug}`;
}
