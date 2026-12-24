import { useForm } from '@tanstack/react-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { marked } from 'marked';
import { useState } from 'react';
import { type Media, type Project, projectsClient } from '../lib/api.js';
import { assertSaved } from '../lib/assert-ok.js';
import { queryKeys } from '../lib/query.js';
import { useLivePreview } from '../lib/use-live-preview.js';
import { required, slug } from '../lib/validators.js';
import { ImageUploadWidget } from './ImageUploadWidget.js';
import { TextField } from './ui/Field.js';
import { FormLayout } from './ui/FormLayout.js';
import { MarkdownField } from './ui/MarkdownField.js';

interface ProjectFormProps {
  project?: Project;
  onSaved?: (project: Project) => void;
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

export function ProjectForm({ project, onSaved }: ProjectFormProps) {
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

  return (
    <FormLayout
      onSubmit={form.handleSubmit}
      pending={save.isPending}
      error={save.error}
      main={
        <>
          <form.Field name="name" validators={{ onChange: required('Name') }}>
            {(field) => <TextField field={field} id="name-input" label="Name" />}
          </form.Field>
          <form.Field name="summary" validators={{ onChange: required('Summary') }}>
            {(field) => (
              <TextField
                field={field}
                id="summary-input"
                label="Summary"
                hint="One sentence. It is the first thing visitors read about the project."
              />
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
        </>
      }
      aside={
        <>
          <form.Field name="slug" validators={{ onChange: slug }}>
            {(field) => (
              <TextField
                field={field}
                id="slug-input"
                label="Slug"
                placeholder="my-project"
                spellCheck={false}
              />
            )}
          </form.Field>
          <form.Field name="featuredOrder">
            {(field) => (
              <TextField
                field={field}
                id="featured-order-input"
                type="number"
                label="Featured order"
                hint="Lower numbers come first. Empty means not featured."
                optional
              />
            )}
          </form.Field>
          <div className="grid grid-cols-2 gap-4">
            <form.Field name="startedAt">
              {(field) => (
                <TextField field={field} id="started-at-input" type="date" label="Started at" />
              )}
            </form.Field>
            <form.Field name="endedAt">
              {(field) => (
                <TextField field={field} id="ended-at-input" type="date" label="Ended at" />
              )}
            </form.Field>
          </div>
          <form.Field name="liveUrl">
            {(field) => (
              <TextField
                field={field}
                id="live-url-input"
                type="url"
                label="Live URL"
                placeholder="https://"
                optional
              />
            )}
          </form.Field>
          <form.Field name="repoUrl">
            {(field) => (
              <TextField
                field={field}
                id="repo-url-input"
                type="url"
                label="Repository URL"
                placeholder="https://"
                optional
              />
            )}
          </form.Field>
          <ImageUploadWidget
            hasImage={Boolean(heroMedia ?? project?.heroMediaId)}
            onSuccess={setHeroMedia}
          />
        </>
      }
    />
  );
}
