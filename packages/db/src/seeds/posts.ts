import { readFileSync } from 'node:fs';
import { asc } from 'drizzle-orm';
import type { drizzle } from 'drizzle-orm/postgres-js';
import { posts, users } from '../schema/index.js';

type DbClient = Pick<ReturnType<typeof drizzle>, 'select' | 'insert'>;

const ONE_MINUTE_MS = 60_000;

export interface SeedPost {
  slug: string;
  title: string;
  excerpt: string;
  content: string;
}

function readPost(file: string): string {
  return readFileSync(new URL(`./posts/${file}.md`, import.meta.url), 'utf8');
}

export const seedPostsNewestFirst: readonly SeedPost[] = [
  {
    slug: 'the-deploy-was-green-and-nothing-had-happened',
    title: 'The deploy was green and nothing had happened',
    excerpt:
      'One small job misled me three times. What each one taught me about checks that pass without checking.',
    content: readPost('green-deploy'),
  },
  {
    slug: 'a-code-index-that-answered-from-the-wrong-branch',
    title: 'A code index that answered from the wrong branch',
    excerpt:
      'With several git worktrees open, my tool gave real answers about code that was not there. How I fixed it, and how the fix went from 2m38s to 2.1s.',
    content: readPost('wrong-branch'),
  },
  {
    slug: 'the-planet-on-my-home-page',
    title: 'The planet on my home page',
    excerpt:
      'From 206 KB of Three.js to about 12 KB of WebGL2, with clicks that land where you click and a satellite that obeys gravity.',
    content: readPost('circuit-planet'),
  },
];

export async function addMissingPosts(db: DbClient): Promise<number> {
  const [author] = await db
    .select({ id: users.id })
    .from(users)
    .orderBy(asc(users.createdAt))
    .limit(1);
  if (!author) return 0;

  const now = Date.now();
  const added = await db
    .insert(posts)
    .values(
      seedPostsNewestFirst.map((post, age) => {
        const publishedAt = new Date(now - age * ONE_MINUTE_MS);
        return {
          ...post,
          status: 'published' as const,
          userId: author.id,
          publishedAt,
          createdAt: publishedAt,
        };
      })
    )
    .onConflictDoNothing({ target: posts.slug })
    .returning({ slug: posts.slug });
  return added.length;
}
