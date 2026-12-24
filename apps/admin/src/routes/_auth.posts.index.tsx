import { createFileRoute, Link } from '@tanstack/react-router';
import { PostsTable } from '../components/PostsTable.js';
import { buttonClass } from '../components/ui/Button.js';
import { Page } from '../components/ui/Page.js';

export const Route = createFileRoute('/_auth/posts/')({
  component: ListPage,
});

function ListPage() {
  return (
    <Page
      title="Posts"
      action={
        <Link to="/posts/new" className={buttonClass()}>
          New post
        </Link>
      }
    >
      <PostsTable />
    </Page>
  );
}
