import { createFileRoute, Link } from '@tanstack/react-router';
import { ProjectsTable } from '../components/ProjectsTable.js';
import { buttonClass } from '../components/ui/Button.js';
import { Page } from '../components/ui/Page.js';

export const Route = createFileRoute('/_auth/projects/')({
  component: ListPage,
});

function ListPage() {
  return (
    <Page
      title="Projects"
      action={
        <Link to="/projects/new" className={buttonClass()}>
          New project
        </Link>
      }
    >
      <ProjectsTable />
    </Page>
  );
}
