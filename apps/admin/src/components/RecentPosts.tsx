import { Card, CardBody, CardHeader } from '@jcsoftdev/ui/containers/card';
import { EmptyState } from '@jcsoftdev/ui/states/empty-state';
import { ErrorState } from '@jcsoftdev/ui/states/error-state';
import { Skeleton } from '@jcsoftdev/ui/states/skeleton';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { type Post, type PostStatus, type PostsListResponse, postsClient } from '../lib/api.js';
import { assertOkJson } from '../lib/assert-ok.js';
import { formatDay } from '../lib/format-date.js';
import { queryKeys } from '../lib/query.js';

const SHOWN_POSTS = 5;

interface RecentPostsProps {
  status: PostStatus;
  title: string;
  emptyTitle: string;
  emptyText: string;
}

export function RecentPosts({ status, title, emptyTitle, emptyText }: RecentPostsProps) {
  const query = { status, limit: String(SHOWN_POSTS), offset: '0' };
  const { data, isError, refetch } = useQuery({
    queryKey: queryKeys.posts.list(query),
    queryFn: async () => assertOkJson<PostsListResponse>(await postsClient.list(query), 'posts'),
  });

  return (
    <Card>
      <CardHeader title={<h2 className="m-0 text-card-title">{title}</h2>} />
      {!data && isError && (
        <ErrorState title="Could not load these posts" onRetry={() => void refetch()} />
      )}
      {!data && !isError && (
        <CardBody>
          <Skeleton variant="list" count={3} />
        </CardBody>
      )}
      {data?.items.length === 0 && <EmptyState title={emptyTitle} description={emptyText} />}
      <ul className="m-0 list-none p-0">
        {data?.items.map((post) => (
          <PostRow key={post.id} post={post} />
        ))}
      </ul>
    </Card>
  );
}

function PostRow({ post }: { post: Post }) {
  return (
    <li className="border-b-divider last:border-b-0">
      <Link
        to="/posts/$id/edit"
        params={{ id: post.id }}
        className="flex items-baseline justify-between gap-4 px-card py-3 hover:bg-surface-2"
      >
        <span className="min-w-0 text-row-title text-ink">{post.title}</span>
        <span className="shrink-0 text-ink-3 text-meta">{formatDay(post.updatedAt)}</span>
      </Link>
    </li>
  );
}
