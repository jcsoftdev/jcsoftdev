import { buttonClasses } from '@jcsoftdev/ui/atoms/button';
import { createFileRoute, Link } from '@tanstack/react-router';
import { ContentCounts } from '../components/ContentCounts.js';
import { RecentPosts } from '../components/RecentPosts.js';
import { Page } from '../components/ui/Page.js';

export const Route = createFileRoute('/_auth/dashboard')({
  component: DashboardPage,
});

function DashboardPage() {
  return (
    <Page
      title="Dashboard"
      lede="What is live and what is a draft."
      action={
        <Link to="/posts/new" className={buttonClasses({ variant: 'primary' })}>
          New post
        </Link>
      }
    >
      <ContentCounts />
      <div className="grid items-start gap-4 @min-[760px]/page:grid-cols-2">
        <RecentPosts
          status="draft"
          title="Drafts"
          emptyTitle="Nothing in progress"
          emptyText="A new post starts as a draft that only you can see."
        />
        <RecentPosts
          status="published"
          title="Published"
          emptyTitle="Nothing published yet"
          emptyText="Set a draft to Published to put it on the site."
        />
      </div>
    </Page>
  );
}
