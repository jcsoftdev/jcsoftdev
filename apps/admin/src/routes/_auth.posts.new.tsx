import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { PostEditor } from '../components/PostEditor.js';
import { Page } from '../components/ui/Page.js';

export const Route = createFileRoute('/_auth/posts/new')({
  component: NewPage,
});

function NewPage() {
  const navigate = useNavigate();
  const backToList = () => void navigate({ to: '/posts' });

  return (
    <Page title="New post" back={{ to: '/posts', label: 'Posts' }}>
      <PostEditor onSaved={backToList} onCancel={backToList} />
    </Page>
  );
}
