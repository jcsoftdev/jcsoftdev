import { useQueries } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { experiencesClient, postsClient, projectsClient } from '../lib/api.js';
import { assertOkJson } from '../lib/assert-ok.js';
import { queryKeys } from '../lib/query.js';

const COUNT_ONLY = { limit: '1', offset: '0' };

const COLLECTIONS = [
  { to: '/posts', label: 'Posts', key: queryKeys.posts, client: postsClient },
  { to: '/projects', label: 'Projects', key: queryKeys.projects, client: projectsClient },
  {
    to: '/experiences',
    label: 'Experience',
    key: queryKeys.experiences,
    client: experiencesClient,
  },
] as const;

export function ContentCounts() {
  const counts = useQueries({
    queries: COLLECTIONS.map(({ label, key, client }) => ({
      queryKey: key.list(COUNT_ONLY),
      queryFn: async () => assertOkJson<{ total: number }>(await client.list(COUNT_ONLY), label),
    })),
  });

  return (
    <section>
      <h2 className="border-b border-line-strong pb-2 text-lg">All content</h2>
      <ul>
        {COLLECTIONS.map(({ to, label }, index) => (
          <li key={to} className="border-b border-line">
            <Link
              to={to}
              className="flex items-baseline justify-between gap-6 py-3 font-medium text-ink-soft hover:text-action"
            >
              {label}
              <span className="text-ink tabular-nums">{counts[index]?.data?.total ?? '…'}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
