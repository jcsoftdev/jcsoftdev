import { createFileRoute, Link } from '@tanstack/react-router';
import { ContentCounts } from '../components/ContentCounts.js';
import { RecentPosts } from '../components/RecentPosts.js';
import { buttonClass } from '../components/ui/Button.js';
import { Page } from '../components/ui/Page.js';

export const Route = createFileRoute('/_auth/dashboard')({
  component: DashboardPage,
});

function DashboardPage() {
  return (
    <Page
      title="Dashboard"
      action={
        <Link to="/posts/new" className={buttonClass()}>
          New post
        </Link>
      }
    >
      <div className="grid gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="flex min-w-0 flex-col gap-10">
          <RecentPosts
            status="draft"
            title="Drafts"
            emptyText="Nothing in progress. A new post starts as a draft that only you can see."
          />
          <RecentPosts
            status="published"
            title="Published"
            emptyText="Nothing published yet. Set a draft to Published to put it on the site."
          />
        </div>
        <ContentCounts />
      </div>
    </Page>
  );
}
