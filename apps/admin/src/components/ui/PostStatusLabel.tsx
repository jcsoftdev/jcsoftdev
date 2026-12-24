import type { PostStatus } from '../../lib/api.js';

const DOTS: Record<PostStatus, string> = {
  draft: 'bg-draft',
  published: 'bg-published',
  archived: 'bg-line-strong',
};

export function PostStatusLabel({ status }: { status: PostStatus }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span aria-hidden="true" className={`size-2 rounded-full ${DOTS[status]}`} />
      <span className="capitalize">{status}</span>
    </span>
  );
}
