import { Button, buttonClasses } from '@jcsoftdev/ui/atoms/button';
import { type RowActionItem, RowActions } from '@jcsoftdev/ui/containers/row-actions';
import { ExternalLink } from '@jcsoftdev/ui/icons';
import { Segmented } from '@jcsoftdev/ui/navigation/segmented';
import { EmptyState } from '@jcsoftdev/ui/states/empty-state';
import { Link } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { useState } from 'react';
import { type Post, type PostStatus, postsClient } from '../lib/api.js';
import { formatDay } from '../lib/format-date.js';
import { queryKeys } from '../lib/query.js';
import { publicPostUrl } from '../lib/site.js';
import { usePagedList } from '../lib/use-paged-list.js';
import { PagedTable } from './ui/PagedTable.js';
import { PostStatusChip } from './ui/PostStatusChip.js';
import { RowTitle } from './ui/RowTitle.js';

type StatusFilter = PostStatus | 'all';

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'draft', label: 'Drafts' },
  { value: 'published', label: 'Published' },
  { value: 'archived', label: 'Archived' },
];

function moreActions(post: Post): RowActionItem[] {
  return [
    {
      id: 'view',
      label: 'View on the site',
      icon: <ExternalLink />,
      disabled: post.status !== 'published',
      onSelect: () => window.open(publicPostUrl(post.slug), '_blank', 'noreferrer'),
    },
  ];
}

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
    cell: ({ row }) => <PostStatusChip status={row.original.status} />,
  },
  {
    accessorKey: 'createdAt',
    header: 'Created',
    meta: { className: 'max-md:hidden whitespace-nowrap' },
    cell: ({ row }) => formatDay(row.original.createdAt),
  },
  {
    id: 'actions',
    header: 'Actions',
    enableSorting: false,
    meta: { className: 'w-px text-right' },
    cell: ({ row: { original: post } }) => (
      <RowActions
        label={`More actions for ${post.title}`}
        primary={
          <Button asChild size="sm" className="max-sm:hidden">
            <Link to="/posts/$id/edit" params={{ id: post.id }}>
              Edit
            </Link>
          </Button>
        }
        items={moreActions(post)}
      />
    ),
  },
];

export function PostsTable() {
  const [status, setStatus] = useState<StatusFilter>('all');
  const list = usePagedList<Post>({
    noun: 'posts',
    filters: status === 'all' ? {} : { status },
    queryKey: queryKeys.posts.list,
    fetchPage: postsClient.list,
  });

  return (
    <div className="flex flex-col gap-4">
      <Segmented
        aria-label="Status"
        className="self-start"
        options={STATUS_FILTERS}
        value={status}
        onValueChange={(value) => {
          setStatus(value as StatusFilter);
          list.goToPage(1);
        }}
      />
      <PagedTable list={list} columns={columns} empty={<NoPosts status={status} />} />
    </div>
  );
}

function NoPosts({ status }: { status: StatusFilter }) {
  if (status !== 'all') {
    return (
      <EmptyState
        icon="search"
        title={`No ${status} posts`}
        description="Choose another status to see the rest of your posts."
      />
    );
  }
  return (
    <EmptyState
      icon="inbox"
      title="No posts yet"
      description="Posts you publish here appear in the Writing section of the site. Drafts stay private."
      action={
        <Link to="/posts/new" className={buttonClasses({ variant: 'primary' })}>
          Write the first post
        </Link>
      }
    />
  );
}
