import { useQuery } from '@tanstack/react-query';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { ProjectForm } from '../components/ProjectForm.js';
import { RecordPage } from '../components/ui/RecordPage.js';
import { type Project, projectsClient } from '../lib/api.js';
import { assertOkJson } from '../lib/assert-ok.js';
import { queryKeys } from '../lib/query.js';

export const Route = createFileRoute('/_auth/projects/$id/edit')({
  component: EditPage,
});

function EditPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const backToList = () => void navigate({ to: '/projects' });
  const query = useQuery({
    queryKey: queryKeys.projects.detail(id),
    queryFn: async () => assertOkJson<Project>(await projectsClient.get(id), 'project'),
  });

  return (
    <RecordPage
      title="Edit project"
      back={{ to: '/projects', label: 'Projects' }}
      noun="project"
      query={query}
    >
      {(project) => <ProjectForm project={project} onSaved={backToList} onCancel={backToList} />}
    </RecordPage>
  );
}
