import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { ExperienceForm } from '../components/ExperienceForm.js';
import { Page } from '../components/ui/Page.js';

export const Route = createFileRoute('/_auth/experiences/new')({
  component: NewPage,
});

function NewPage() {
  const navigate = useNavigate();

  return (
    <Page title="New role" back={{ to: '/experiences', label: 'Experience' }}>
      <ExperienceForm onSaved={() => navigate({ to: '/experiences' })} />
    </Page>
  );
}
