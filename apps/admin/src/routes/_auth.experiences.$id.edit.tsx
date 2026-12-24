import { useQuery } from '@tanstack/react-query';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { ExperienceForm } from '../components/ExperienceForm.js';
import { RecordPage } from '../components/ui/RecordPage.js';
import { type Experience, experiencesClient } from '../lib/api.js';
import { assertOkJson } from '../lib/assert-ok.js';
import { queryKeys } from '../lib/query.js';

export const Route = createFileRoute('/_auth/experiences/$id/edit')({
  component: EditPage,
});

function EditPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const backToList = () => void navigate({ to: '/experiences' });
  const query = useQuery({
    queryKey: queryKeys.experiences.detail(id),
    queryFn: async () => assertOkJson<Experience>(await experiencesClient.get(id), 'experience'),
  });

  return (
    <RecordPage
      title="Edit role"
      back={{ to: '/experiences', label: 'Experience' }}
      noun="experience"
      query={query}
    >
      {(experience) => (
        <ExperienceForm experience={experience} onSaved={backToList} onCancel={backToList} />
      )}
    </RecordPage>
  );
}
