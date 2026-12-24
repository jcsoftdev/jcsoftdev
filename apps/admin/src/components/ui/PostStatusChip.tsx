import { Chip, type ChipTone } from '@jcsoftdev/ui/atoms/chip';
import type { PostStatus } from '../../lib/api.js';

const TONES: Record<PostStatus, ChipTone> = {
  published: 'success',
  draft: 'warning',
  archived: 'neutral',
};

export function PostStatusChip({ status }: { status: PostStatus }) {
  return (
    <Chip tone={TONES[status]} className="capitalize">
      {status}
    </Chip>
  );
}
