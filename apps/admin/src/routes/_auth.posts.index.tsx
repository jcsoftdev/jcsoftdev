import { buttonClasses } from '@jcsoftdev/ui/atoms/button';
import { createFileRoute, Link } from '@tanstack/react-router';
import { PostsTable } from '../components/PostsTable.js';
import { Page } from '../components/ui/Page.js';

export const Route = createFileRoute('/_auth/posts/')({
  component: ListPage,
});

function ListPage() {
  return (
    <Page
      title="Posts"
      lede="Articles for the Writing section."
      action={
        <Link to="/posts/new" className={buttonClasses({ variant: 'primary' })}>
          New post
        </Link>
      }
    >
      <PostsTable />
    </Page>
  );
}
