import { buttonClasses } from '@jcsoftdev/ui/atoms/button';
import { createFileRoute, Link } from '@tanstack/react-router';
import { ProjectsTable } from '../components/ProjectsTable.js';
import { Page } from '../components/ui/Page.js';

export const Route = createFileRoute('/_auth/projects/')({
  component: ListPage,
});

function ListPage() {
  return (
    <Page
      title="Projects"
      lede="The work shown on the site."
      action={
        <Link to="/projects/new" className={buttonClasses({ variant: 'primary' })}>
          New project
        </Link>
      }
    >
      <ProjectsTable />
    </Page>
  );
}
