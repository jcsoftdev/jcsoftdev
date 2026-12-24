import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { ProjectForm } from '../components/ProjectForm.js';
import { Page } from '../components/ui/Page.js';

export const Route = createFileRoute('/_auth/projects/new')({
  component: NewPage,
});

function NewPage() {
  const navigate = useNavigate();
  const backToList = () => void navigate({ to: '/projects' });

  return (
    <Page title="New project" back={{ to: '/projects', label: 'Projects' }}>
      <ProjectForm onSaved={backToList} onCancel={backToList} />
    </Page>
  );
}
