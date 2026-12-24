import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { type PostStatus, type PostsListResponse, postsClient } from '../lib/api.js';
import { assertOkJson } from '../lib/assert-ok.js';
import { formatDay } from '../lib/format-date.js';
import { queryKeys } from '../lib/query.js';
import { Alert } from './ui/Alert.js';

const SHOWN_POSTS = 5;

interface RecentPostsProps {
  status: PostStatus;
  title: string;
  emptyText: string;
}

export function RecentPosts({ status, title, emptyText }: RecentPostsProps) {
  const query = { status, limit: String(SHOWN_POSTS), offset: '0' };
  const { data, isError } = useQuery({
    queryKey: queryKeys.posts.list(query),
    queryFn: async () => assertOkJson<PostsListResponse>(await postsClient.list(query), 'posts'),
  });

  return (
    <section>
      <h2 className="border-b border-line-strong pb-2 text-lg">{title}</h2>
      {isError && !data && (
        <div className="mt-4">
          <Alert>Could not load these posts. The API may be down.</Alert>
        </div>
      )}
      {!data && !isError && <div className="skeleton my-4 h-5 w-3/5" />}
      {data?.items.length === 0 && <p className="py-4 text-ink-muted">{emptyText}</p>}
      <ul>
        {data?.items.map((post) => (
          <li key={post.id} className="border-b border-line">
            <Link
              to="/posts/$id/edit"
              params={{ id: post.id }}
              className="group flex items-baseline justify-between gap-6 py-3"
            >
              <span className="min-w-0 font-semibold text-ink group-hover:text-action">
                {post.title}
              </span>
              <span className="shrink-0 text-sm text-ink-muted">
                Edited {formatDay(post.updatedAt)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
