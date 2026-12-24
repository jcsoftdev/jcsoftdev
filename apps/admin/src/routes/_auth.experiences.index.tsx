import { buttonClasses } from '@jcsoftdev/ui/atoms/button';
import { createFileRoute, Link } from '@tanstack/react-router';
import { ExperiencesTable } from '../components/ExperiencesTable.js';
import { Page } from '../components/ui/Page.js';

export const Route = createFileRoute('/_auth/experiences/')({
  component: ListPage,
});

function ListPage() {
  return (
    <Page
      title="Experience"
      lede="The roles in your work history."
      action={
        <Link to="/experiences/new" className={buttonClasses({ variant: 'primary' })}>
          New role
        </Link>
      }
    >
      <ExperiencesTable />
    </Page>
  );
}
