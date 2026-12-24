import { DatePicker } from '@jcsoftdev/ui/forms/date-picker';
import { Input } from '@jcsoftdev/ui/forms/input';
import { toast } from '@jcsoftdev/ui/overlays/toaster';
import { useForm, useStore } from '@tanstack/react-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { marked } from 'marked';
import { useState } from 'react';
import { type Media, type Project, projectsClient } from '../lib/api.js';
import { assertSaved } from '../lib/assert-ok.js';
import { queryKeys } from '../lib/query.js';
import { useLivePreview } from '../lib/use-live-preview.js';
import { required, slug } from '../lib/validators.js';
import { ImageUploadWidget } from './ImageUploadWidget.js';
import { FormField } from './ui/FormField.js';
import { FormCard, FormLayout } from './ui/FormLayout.js';
import { dateControl, textControl } from './ui/form-controls.js';
import { MarkdownField } from './ui/MarkdownField.js';

interface ProjectFormProps {
  project?: Project;
  onSaved?: (project: Project) => void;
  onCancel?: () => void;
}

interface ProjectValues {
  slug: string;
  name: string;
  summary: string;
  description: string;
  repoUrl: string;
  liveUrl: string;
  featuredOrder: string;
  startedAt: string;
  endedAt: string;
}

const PREVIEW_DELAY_MS = 300;

async function renderMarkdown(source: string): Promise<string> {
  return marked.parse(source, { gfm: true });
}

function createProject(values: ProjectValues, heroMedia: Media | null) {
  return projectsClient.create({
    slug: values.slug,
    name: values.name,
    summary: values.summary,
    ...(values.description ? { description: values.description } : {}),
    ...(values.repoUrl ? { repoUrl: values.repoUrl } : {}),
    ...(values.liveUrl ? { liveUrl: values.liveUrl } : {}),
    ...(values.featuredOrder ? { featuredOrder: Number(values.featuredOrder) } : {}),
    ...(values.startedAt ? { startedAt: values.startedAt } : {}),
    ...(values.endedAt ? { endedAt: values.endedAt } : {}),
    ...(heroMedia ? { heroMediaId: heroMedia.id } : {}),
  });
}

function updateProject(project: Project, values: ProjectValues, heroMedia: Media | null) {
  return projectsClient.update(project.id, {
    slug: values.slug,
    name: values.name,
    summary: values.summary,
    description: values.description || null,
    repoUrl: values.repoUrl || null,
    liveUrl: values.liveUrl || null,
    featuredOrder: values.featuredOrder ? Number(values.featuredOrder) : null,
    startedAt: values.startedAt || null,
    endedAt: values.endedAt || null,
    heroMediaId: heroMedia?.id ?? project.heroMediaId ?? null,
  });
}

export function ProjectForm({ project, onSaved, onCancel }: ProjectFormProps) {
  const queryClient = useQueryClient();
  const preview = useLivePreview(project?.description ?? '', renderMarkdown, PREVIEW_DELAY_MS);
  const [heroMedia, setHeroMedia] = useState<Media | null>(null);

  const save = useMutation({
    mutationFn: async (values: ProjectValues) =>
      assertSaved<Project>(
        await (project
          ? updateProject(project, values, heroMedia)
          : createProject(values, heroMedia)),
        'project'
      ),
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.all });
      toast.success('Project saved');
      onSaved?.(saved);
    },
  });

  const form = useForm({
    defaultValues: {
      slug: project?.slug ?? '',
      name: project?.name ?? '',
      summary: project?.summary ?? '',
      description: project?.description ?? '',
      repoUrl: project?.repoUrl ?? '',
      liveUrl: project?.liveUrl ?? '',
      featuredOrder: project?.featuredOrder != null ? String(project.featuredOrder) : '',
      startedAt: project?.startedAt ?? '',
      endedAt: project?.endedAt ?? '',
    } satisfies ProjectValues,
    onSubmit: ({ value }) => save.mutate(value),
  });

  const dirty = useStore(form.store, (state) => state.isDirty) || heroMedia !== null;

  return (
    <FormLayout
      onSubmit={form.handleSubmit}
      onCancel={onCancel}
      pending={save.isPending}
      dirty={dirty}
      error={save.error}
      main={
        <FormCard title="Project">
          <form.Field name="name" validators={{ onChange: required('Name') }}>
            {(field) => (
              <FormField field={field} id="name-input" label="Name">
                <Input {...textControl(field)} />
              </FormField>
            )}
          </form.Field>
          <form.Field name="summary" validators={{ onChange: required('Summary') }}>
            {(field) => (
              <FormField
                field={field}
                id="summary-input"
                label="Summary"
                hint="One sentence. It is the first thing visitors read about the project."
              >
                <Input {...textControl(field)} />
              </FormField>
            )}
          </form.Field>
          <form.Field name="description">
            {(field) => (
              <MarkdownField
                field={field}
                id="description-input"
                label="Description (Markdown)"
                placeholder="What it does, your part in it, and what changed because of it."
                preview={preview}
                previewTestId="description-preview"
              />
            )}
          </form.Field>
        </FormCard>
      }
      aside={
        <>
          <FormCard title="On the site">
            <form.Field name="slug" validators={{ onChange: slug }}>
              {(field) => (
                <FormField field={field} id="slug-input" label="Slug">
                  <Input {...textControl(field)} placeholder="my-project" spellCheck={false} />
                </FormField>
              )}
            </form.Field>
            <form.Field name="featuredOrder">
              {(field) => (
                <FormField
                  field={field}
                  id="featured-order-input"
                  label="Featured order"
                  hint="Lower numbers come first. Empty means not featured."
                  optional
                >
                  <Input {...textControl(field)} type="number" />
                </FormField>
              )}
            </form.Field>
            <ImageUploadWidget
              hasImage={Boolean(heroMedia ?? project?.heroMediaId)}
              onSuccess={setHeroMedia}
            />
          </FormCard>
          <FormCard title="Links">
            <form.Field name="liveUrl">
              {(field) => (
                <FormField field={field} id="live-url-input" label="Live URL" optional>
                  <Input {...textControl(field)} type="url" placeholder="https://" />
                </FormField>
              )}
            </form.Field>
            <form.Field name="repoUrl">
              {(field) => (
                <FormField field={field} id="repo-url-input" label="Repository URL" optional>
                  <Input {...textControl(field)} type="url" placeholder="https://" />
                </FormField>
              )}
            </form.Field>
          </FormCard>
          <FormCard title="Dates">
            <form.Field name="startedAt">
              {(field) => (
                <FormField field={field} id="started-at-input" label="Started at" optional>
                  <DatePicker {...dateControl(field)} />
                </FormField>
              )}
            </form.Field>
            <form.Field name="endedAt">
              {(field) => (
                <FormField field={field} id="ended-at-input" label="Ended at" optional>
                  <DatePicker {...dateControl(field)} />
                </FormField>
              )}
            </form.Field>
          </FormCard>
        </>
      }
    />
  );
}
