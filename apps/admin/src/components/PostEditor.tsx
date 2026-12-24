import { useForm } from '@tanstack/react-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { type Media, type Post, type PostStatus, postsClient, previewClient } from '../lib/api.js';
import { assertSaved } from '../lib/assert-ok.js';
import { queryKeys } from '../lib/query.js';
import { useLivePreview } from '../lib/use-live-preview.js';
import { required, slug } from '../lib/validators.js';
import { ImageUploadWidget } from './ImageUploadWidget.js';
import { SelectField, TextAreaField, TextField } from './ui/Field.js';
import { FormLayout } from './ui/FormLayout.js';
import { MarkdownField } from './ui/MarkdownField.js';

interface PostEditorProps {
  post?: Post;
  onSaved?: (post: Post) => void;
}

interface PostValues {
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  status: PostStatus;
}

const PREVIEW_DELAY_MS = 400;

const STATUS_OPTIONS: { value: PostStatus; label: string }[] = [
  { value: 'draft', label: 'Draft' },
  { value: 'published', label: 'Published' },
  { value: 'archived', label: 'Archived' },
];

async function renderMdx(source: string): Promise<string | null> {
  const res = await previewClient.compile(source);
  if (!res.ok) return null;
  const { html } = (await res.json()) as { html: string };
  return html;
}

export function PostEditor({ post, onSaved }: PostEditorProps) {
  const queryClient = useQueryClient();
  const preview = useLivePreview(post?.content ?? '', renderMdx, PREVIEW_DELAY_MS);
  const [heroMedia, setHeroMedia] = useState<Media | null>(null);

  const save = useMutation({
    mutationFn: async (values: PostValues) => {
      const heroMediaId = heroMedia?.id ?? post?.heroMediaId;
      const body = {
        ...values,
        excerpt: values.excerpt || undefined,
        ...(heroMediaId ? { heroMediaId } : {}),
      };
      const res = post ? await postsClient.update(post.id, body) : await postsClient.create(body);
      return assertSaved<Post>(res, 'post');
    },
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.posts.all });
      onSaved?.(saved);
    },
  });

  const form = useForm({
    defaultValues: {
      title: post?.title ?? '',
      slug: post?.slug ?? '',
      content: post?.content ?? '',
      excerpt: post?.excerpt ?? '',
      status: post?.status ?? 'draft',
    } as PostValues,
    onSubmit: ({ value }) => save.mutate(value),
  });

  return (
    <FormLayout
      onSubmit={form.handleSubmit}
      pending={save.isPending}
      error={save.error}
      main={
        <>
          <form.Field name="title" validators={{ onChange: required('Title') }}>
            {(field) => <TextField field={field} id="title-input" label="Title" />}
          </form.Field>
          <form.Field name="content">
            {(field) => (
              <MarkdownField
                field={field}
                id="content-input"
                label="Content (MDX)"
                placeholder="Write in Markdown. MDX components work too."
                preview={preview}
              />
            )}
          </form.Field>
        </>
      }
      aside={
        <>
          <form.Field name="status">
            {(field) => (
              <SelectField
                field={field}
                id="status-input"
                label="Status"
                hint="Only published posts appear on the site."
                options={STATUS_OPTIONS}
              />
            )}
          </form.Field>
          <form.Field name="slug" validators={{ onChange: slug }}>
            {(field) => (
              <TextField
                field={field}
                id="post-slug-input"
                label="Slug"
                placeholder="my-post"
                spellCheck={false}
              />
            )}
          </form.Field>
          <form.Field name="excerpt">
            {(field) => (
              <TextAreaField
                field={field}
                id="excerpt-input"
                label="Excerpt"
                hint="Shown in the list of posts."
                optional
              />
            )}
          </form.Field>
          <ImageUploadWidget
            hasImage={Boolean(heroMedia ?? post?.heroMediaId)}
            onSuccess={setHeroMedia}
          />
        </>
      }
    />
  );
}
