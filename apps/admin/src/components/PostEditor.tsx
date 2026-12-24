import { Input } from '@jcsoftdev/ui/forms/input';
import { NativeSelect } from '@jcsoftdev/ui/forms/native-select';
import { Textarea } from '@jcsoftdev/ui/forms/textarea';
import { toast } from '@jcsoftdev/ui/overlays/toaster';
import { useForm, useStore } from '@tanstack/react-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { type Media, type Post, type PostStatus, postsClient, previewClient } from '../lib/api.js';
import { assertSaved } from '../lib/assert-ok.js';
import { queryKeys } from '../lib/query.js';
import { useLivePreview } from '../lib/use-live-preview.js';
import { required, slug } from '../lib/validators.js';
import { ImageUploadWidget } from './ImageUploadWidget.js';
import { FormField } from './ui/FormField.js';
import { FormCard, FormLayout } from './ui/FormLayout.js';
import { textControl } from './ui/form-controls.js';
import { MarkdownField } from './ui/MarkdownField.js';

interface PostEditorProps {
  post?: Post;
  onSaved?: (post: Post) => void;
  onCancel?: () => void;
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

export function PostEditor({ post, onSaved, onCancel }: PostEditorProps) {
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
      toast.success('Post saved');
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

  const dirty = useStore(form.store, (state) => state.isDirty) || heroMedia !== null;

  return (
    <FormLayout
      onSubmit={form.handleSubmit}
      onCancel={onCancel}
      pending={save.isPending}
      dirty={dirty}
      error={save.error}
      main={
        <FormCard title="Post">
          <form.Field name="title" validators={{ onChange: required('Title') }}>
            {(field) => (
              <FormField field={field} id="title-input" label="Title">
                <Input {...textControl(field)} />
              </FormField>
            )}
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
        </FormCard>
      }
      aside={
        <>
          <FormCard title="Publishing">
            <form.Field name="status">
              {(field) => (
                <FormField
                  field={field}
                  id="status-input"
                  label="Status"
                  hint="Only published posts appear on the site."
                >
                  <NativeSelect {...textControl(field)} options={STATUS_OPTIONS} />
                </FormField>
              )}
            </form.Field>
            <form.Field name="slug" validators={{ onChange: slug }}>
              {(field) => (
                <FormField field={field} id="post-slug-input" label="Slug">
                  <Input {...textControl(field)} placeholder="my-post" spellCheck={false} />
                </FormField>
              )}
            </form.Field>
          </FormCard>
          <FormCard title="In the list of posts">
            <form.Field name="excerpt">
              {(field) => (
                <FormField field={field} id="excerpt-input" label="Excerpt" optional>
                  <Textarea {...textControl(field)} rows={4} />
                </FormField>
              )}
            </form.Field>
            <ImageUploadWidget
              hasImage={Boolean(heroMedia ?? post?.heroMediaId)}
              onSuccess={setHeroMedia}
            />
          </FormCard>
        </>
      }
    />
  );
}
