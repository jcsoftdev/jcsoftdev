import { KpiGroup } from '@jcsoftdev/ui/containers/kpi-group';
import { useQueries } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { experiencesClient, postsClient, projectsClient } from '../lib/api.js';
import { assertOkJson } from '../lib/assert-ok.js';
import { queryKeys } from '../lib/query.js';

const COUNT_ONLY = { limit: '1', offset: '0' };

const COLLECTIONS = [
  {
    to: '/posts',
    label: 'Published posts',
    query: { ...COUNT_ONLY, status: 'published' },
    key: queryKeys.posts,
    client: postsClient,
  },
  {
    to: '/posts',
    label: 'Drafts',
    query: { ...COUNT_ONLY, status: 'draft' },
    key: queryKeys.posts,
    client: postsClient,
  },
  {
    to: '/projects',
    label: 'Projects',
    query: COUNT_ONLY,
    key: queryKeys.projects,
    client: projectsClient,
  },
  {
    to: '/experiences',
    label: 'Roles',
    query: COUNT_ONLY,
    key: queryKeys.experiences,
    client: experiencesClient,
  },
] as const;

export function ContentCounts() {
  const counts = useQueries({
    queries: COLLECTIONS.map(({ label, query, key, client }) => ({
      queryKey: key.list(query),
      queryFn: async () => assertOkJson<{ total: number }>(await client.list(query), label),
    })),
  });

  return (
    <KpiGroup
      minColumns={2}
      animate={false}
      items={COLLECTIONS.map(({ to, label }, index) => ({
        id: label,
        label: (
          <Link to={to} className="hover:text-accent-ink hover:underline">
            {label}
          </Link>
        ),
        value: counts[index]?.data?.total ?? '–',
      }))}
    />
  );
}
