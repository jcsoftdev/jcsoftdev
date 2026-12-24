import { useForm } from '@tanstack/react-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { type Experience, experiencesClient } from '../lib/api.js';
import { assertSaved } from '../lib/assert-ok.js';
import { queryKeys } from '../lib/query.js';
import { required } from '../lib/validators.js';
import { TextAreaField, TextField } from './ui/Field.js';
import { FormLayout } from './ui/FormLayout.js';

interface ExperienceFormProps {
  experience?: Experience;
  onSaved?: (experience: Experience) => void;
}

interface ExperienceValues {
  company: string;
  role: string;
  summary: string;
  location: string;
  displayOrder: string;
  startedAt: string;
  endedAt: string;
}

function createExperience(values: ExperienceValues) {
  return experiencesClient.create({
    company: values.company,
    role: values.role,
    ...(values.summary ? { summary: values.summary } : {}),
    ...(values.location ? { location: values.location } : {}),
    displayOrder: Number(values.displayOrder),
    startedAt: values.startedAt,
    ...(values.endedAt ? { endedAt: values.endedAt } : {}),
  });
}

function updateExperience(id: string, values: ExperienceValues) {
  return experiencesClient.update(id, {
    company: values.company,
    role: values.role,
    summary: values.summary || null,
    location: values.location || null,
    displayOrder: Number(values.displayOrder),
    startedAt: values.startedAt,
    endedAt: values.endedAt || null,
  });
}

export function ExperienceForm({ experience, onSaved }: ExperienceFormProps) {
  const queryClient = useQueryClient();

  const save = useMutation({
    mutationFn: async (values: ExperienceValues) =>
      assertSaved<Experience>(
        await (experience ? updateExperience(experience.id, values) : createExperience(values)),
        'experience'
      ),
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.experiences.all });
      onSaved?.(saved);
    },
  });

  const form = useForm({
    defaultValues: {
      company: experience?.company ?? '',
      role: experience?.role ?? '',
      summary: experience?.summary ?? '',
      location: experience?.location ?? '',
      displayOrder: experience?.displayOrder != null ? String(experience.displayOrder) : '',
      startedAt: experience?.startedAt ?? '',
      endedAt: experience?.endedAt ?? '',
    } satisfies ExperienceValues,
    onSubmit: ({ value }) => save.mutate(value),
  });

  return (
    <FormLayout
      onSubmit={form.handleSubmit}
      pending={save.isPending}
      error={save.error}
      main={
        <>
          <form.Field name="company" validators={{ onChange: required('Company') }}>
            {(field) => <TextField field={field} id="company-input" label="Company" />}
          </form.Field>
          <form.Field name="role" validators={{ onChange: required('Role') }}>
            {(field) => <TextField field={field} id="role-input" label="Role" />}
          </form.Field>
          <form.Field name="summary">
            {(field) => (
              <TextAreaField
                field={field}
                id="summary-exp-input"
                label="Summary"
                hint="What you were responsible for and what came out of it."
                rows={8}
                optional
              />
            )}
          </form.Field>
        </>
      }
      aside={
        <>
          <div className="grid grid-cols-2 gap-4">
            <form.Field name="startedAt" validators={{ onSubmit: required('Start date') }}>
              {(field) => (
                <TextField field={field} id="exp-started-at-input" type="date" label="Started at" />
              )}
            </form.Field>
            <form.Field name="endedAt">
              {(field) => (
                <TextField field={field} id="exp-ended-at-input" type="date" label="Ended at" />
              )}
            </form.Field>
          </div>
          <p className="-mt-4 text-sm text-ink-muted">Leave the end empty for a current role.</p>
          <form.Field name="location">
            {(field) => (
              <TextField
                field={field}
                id="location-input"
                label="Location"
                placeholder="Lima, Peru"
                optional
              />
            )}
          </form.Field>
          <form.Field name="displayOrder" validators={{ onChange: required('Display order') }}>
            {(field) => (
              <TextField
                field={field}
                id="display-order-input"
                type="number"
                label="Display order"
                hint="Lower numbers come first."
              />
            )}
          </form.Field>
        </>
      }
    />
  );
}
