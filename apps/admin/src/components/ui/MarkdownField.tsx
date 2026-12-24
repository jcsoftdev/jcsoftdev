import { useState } from 'react';
import type { FieldProps } from './Field.js';
import { RenderedMarkup } from './RenderedMarkup.js';

type Pane = 'write' | 'preview';

const PANES: { id: Pane; label: string }[] = [
  { id: 'write', label: 'Write' },
  { id: 'preview', label: 'Preview' },
];

const PANE_HEIGHT = 'min-h-[24rem] md:min-h-[32rem]';

interface MarkdownFieldProps extends Pick<FieldProps, 'field' | 'id' | 'label'> {
  placeholder: string;
  preview: { html: string | null; pending: boolean; schedule: (source: string) => void };
  previewTestId?: string;
}

export function MarkdownField(props: MarkdownFieldProps) {
  const { field, id, label, placeholder, preview, previewTestId } = props;
  const [pane, setPane] = useState<Pane>('write');
  const hiddenUnless = (shown: Pane) => (pane === shown ? '' : 'max-2xl:hidden');

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex min-h-8 items-center justify-between gap-3">
        <label htmlFor={id} className="text-sm font-semibold text-ink">
          {label}
        </label>
        <fieldset className="flex rounded-md bg-rail p-0.5 2xl:hidden">
          <legend className="sr-only">Editor view</legend>
          {PANES.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={pane === option.id}
              onClick={() => setPane(option.id)}
              className="min-h-8 rounded px-3 text-sm font-medium text-ink-muted transition-colors duration-150 hover:text-ink aria-pressed:bg-action-soft aria-pressed:text-ink"
            >
              {option.label}
            </button>
          ))}
        </fieldset>
      </div>
      <div className="grid gap-6 2xl:grid-cols-2">
        <textarea
          id={id}
          name={field.name}
          value={field.state.value as string}
          placeholder={placeholder}
          onBlur={field.handleBlur}
          onChange={(event) => {
            field.handleChange(event.target.value);
            preview.schedule(event.target.value);
          }}
          className={`control resize-y font-mono leading-relaxed md:text-sm ${PANE_HEIGHT} ${hiddenUnless('write')}`}
        />
        <section
          aria-label="Preview"
          aria-busy={preview.pending}
          className={`min-w-0 overflow-auto rounded-md border border-line px-4 py-3 ${PANE_HEIGHT} ${hiddenUnless('preview')}`}
        >
          {preview.html ? (
            <RenderedMarkup html={preview.html} testId={previewTestId} />
          ) : (
            <p className="text-ink-muted">
              {preview.pending ? 'Rendering preview…' : 'Preview will appear here as you write.'}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
