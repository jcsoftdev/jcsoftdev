import { createFileRoute, Link } from '@tanstack/react-router';
import { ExperiencesTable } from '../components/ExperiencesTable.js';
import { buttonClass } from '../components/ui/Button.js';
import { Page } from '../components/ui/Page.js';

export const Route = createFileRoute('/_auth/experiences/')({
  component: ListPage,
});

function ListPage() {
  return (
    <Page
      title="Experience"
      action={
        <Link to="/experiences/new" className={buttonClass()}>
          New role
        </Link>
      }
    >
      <ExperiencesTable />
    </Page>
  );
}
