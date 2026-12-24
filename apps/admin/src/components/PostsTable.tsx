import { Link } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { useState } from 'react';
import { type Post, type PostStatus, postsClient } from '../lib/api.js';
import { formatDay } from '../lib/format-date.js';
import { queryKeys } from '../lib/query.js';
import { publicPostUrl } from '../lib/site.js';
import { usePagedList } from '../lib/use-paged-list.js';
import { buttonClass } from './ui/Button.js';
import { EmptyState } from './ui/EmptyState.js';
import { PagedTable } from './ui/PagedTable.js';
import { PostStatusLabel } from './ui/PostStatusLabel.js';
import { RowTitle } from './ui/RowTitle.js';

type StatusFilter = PostStatus | '';

const columns: ColumnDef<Post>[] = [
  {
    accessorKey: 'title',
    header: 'Title',
    cell: ({ row: { original: post } }) => (
      <RowTitle
        link={
          <Link to="/posts/$id/edit" params={{ id: post.id }}>
            {post.title}
          </Link>
        }
        detail={post.slug}
      />
    ),
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => <PostStatusLabel status={row.original.status} />,
  },
  {
    accessorKey: 'createdAt',
    header: 'Created',
    meta: { className: 'hidden md:table-cell whitespace-nowrap' },
    cell: ({ row }) => formatDay(row.original.createdAt),
  },
  {
    id: 'actions',
    header: 'Actions',
    enableSorting: false,
    meta: { className: 'w-px whitespace-nowrap text-right' },
    cell: ({ row: { original: post } }) => (
      <div className="flex justify-end gap-2">
        {post.status === 'published' && (
          <a
            href={publicPostUrl(post.slug)}
            target="_blank"
            rel="noreferrer"
            className={`${buttonClass('quiet', 'sm')} max-sm:hidden`}
          >
            View
          </a>
        )}
        <Link
          to="/posts/$id/edit"
          params={{ id: post.id }}
          className={`${buttonClass('secondary', 'sm')} max-sm:hidden`}
        >
          Edit
        </Link>
      </div>
    ),
  },
];

export function PostsTable() {
  const [status, setStatus] = useState<StatusFilter>('');
  const list = usePagedList<Post>({
    noun: 'posts',
    filters: status ? { status } : {},
    queryKey: queryKeys.posts.list,
    fetchPage: postsClient.list,
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <label htmlFor="status-filter" className="text-sm font-semibold text-ink">
          Status
        </label>
        <select
          id="status-filter"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as StatusFilter);
            list.goToPage(0);
          }}
          className="control w-auto"
        >
          <option value="">All</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="archived">Archived</option>
        </select>
      </div>
      <PagedTable list={list} columns={columns} empty={<NoPosts status={status} />} />
    </div>
  );
}

function NoPosts({ status }: { status: StatusFilter }) {
  if (status) {
    return (
      <EmptyState title={`No ${status} posts`}>
        Choose another status to see the rest of your posts.
      </EmptyState>
    );
  }
  return (
    <EmptyState
      title="No posts yet"
      action={
        <Link to="/posts/new" className={buttonClass()}>
          Write the first post
        </Link>
      }
    >
      Posts you publish here appear in the Writing section of the site. Drafts stay private.
    </EmptyState>
  );
}
