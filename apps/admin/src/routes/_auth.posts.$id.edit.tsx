import { useQuery } from '@tanstack/react-query';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { PostEditor } from '../components/PostEditor.js';
import { RecordPage } from '../components/ui/RecordPage.js';
import { type Post, postsClient } from '../lib/api.js';
import { assertOkJson } from '../lib/assert-ok.js';
import { queryKeys } from '../lib/query.js';

export const Route = createFileRoute('/_auth/posts/$id/edit')({
  component: EditPage,
});

function EditPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const backToList = () => void navigate({ to: '/posts' });
  const query = useQuery({
    queryKey: queryKeys.posts.detail(id),
    queryFn: async () => assertOkJson<Post>(await postsClient.get(id), 'post'),
  });

  return (
    <RecordPage title="Edit post" back={{ to: '/posts', label: 'Posts' }} noun="post" query={query}>
      {(post) => <PostEditor post={post} onSaved={backToList} onCancel={backToList} />}
    </RecordPage>
  );
}
