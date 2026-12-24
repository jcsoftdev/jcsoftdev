import { DatePicker } from '@jcsoftdev/ui/forms/date-picker';
import { FormGrid } from '@jcsoftdev/ui/forms/form-grid';
import { Input } from '@jcsoftdev/ui/forms/input';
import { Textarea } from '@jcsoftdev/ui/forms/textarea';
import { toast } from '@jcsoftdev/ui/overlays/toaster';
import { useForm, useStore } from '@tanstack/react-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { type Experience, experiencesClient } from '../lib/api.js';
import { assertSaved } from '../lib/assert-ok.js';
import { queryKeys } from '../lib/query.js';
import { required } from '../lib/validators.js';
import { FormField } from './ui/FormField.js';
import { FormCard, FormLayout } from './ui/FormLayout.js';
import { dateControl, textControl } from './ui/form-controls.js';

interface ExperienceFormProps {
  experience?: Experience;
  onSaved?: (experience: Experience) => void;
  onCancel?: () => void;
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

export function ExperienceForm({ experience, onSaved, onCancel }: ExperienceFormProps) {
  const queryClient = useQueryClient();

  const save = useMutation({
    mutationFn: async (values: ExperienceValues) =>
      assertSaved<Experience>(
        await (experience ? updateExperience(experience.id, values) : createExperience(values)),
        'experience'
      ),
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.experiences.all });
      toast.success('Role saved');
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

  const dirty = useStore(form.store, (state) => state.isDirty);

  return (
    <FormLayout
      onSubmit={form.handleSubmit}
      onCancel={onCancel}
      pending={save.isPending}
      dirty={dirty}
      error={save.error}
      main={
        <FormCard title="Role">
          <FormGrid>
            <form.Field name="company" validators={{ onChange: required('Company') }}>
              {(field) => (
                <FormField field={field} id="company-input" label="Company">
                  <Input {...textControl(field)} />
                </FormField>
              )}
            </form.Field>
            <form.Field name="role" validators={{ onChange: required('Role') }}>
              {(field) => (
                <FormField field={field} id="role-input" label="Role">
                  <Input {...textControl(field)} />
                </FormField>
              )}
            </form.Field>
          </FormGrid>
          <form.Field name="summary">
            {(field) => (
              <FormField
                field={field}
                id="summary-exp-input"
                label="Summary"
                hint="What you were responsible for and what came out of it."
                optional
              >
                <Textarea {...textControl(field)} rows={10} />
              </FormField>
            )}
          </form.Field>
        </FormCard>
      }
      aside={
        <>
          <FormCard title="When and where">
            <form.Field name="startedAt" validators={{ onSubmit: required('Start date') }}>
              {(field) => (
                <FormField field={field} id="exp-started-at-input" label="Started at">
                  <DatePicker {...dateControl(field)} />
                </FormField>
              )}
            </form.Field>
            <form.Field name="endedAt">
              {(field) => (
                <FormField
                  field={field}
                  id="exp-ended-at-input"
                  label="Ended at"
                  hint="Leave it empty for a current role."
                  optional
                >
                  <DatePicker {...dateControl(field)} />
                </FormField>
              )}
            </form.Field>
            <form.Field name="location">
              {(field) => (
                <FormField field={field} id="location-input" label="Location" optional>
                  <Input {...textControl(field)} placeholder="Lima, Peru" />
                </FormField>
              )}
            </form.Field>
          </FormCard>
          <FormCard title="On the site">
            <form.Field name="displayOrder" validators={{ onChange: required('Display order') }}>
              {(field) => (
                <FormField
                  field={field}
                  id="display-order-input"
                  label="Display order"
                  hint="Lower numbers come first."
                >
                  <Input {...textControl(field)} type="number" />
                </FormField>
              )}
            </form.Field>
          </FormCard>
        </>
      }
    />
  );
}
