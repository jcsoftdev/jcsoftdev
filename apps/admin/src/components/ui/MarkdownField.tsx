import { Label } from '@jcsoftdev/ui/forms/label';
import { Textarea } from '@jcsoftdev/ui/forms/textarea';
import { Segmented } from '@jcsoftdev/ui/navigation/segmented';
import type { AnyFieldApi } from '@tanstack/react-form';
import { useState } from 'react';
import { textControl } from './form-controls.js';
import { RenderedMarkup } from './RenderedMarkup.js';

type Pane = 'write' | 'preview';

const PANES: { value: Pane; label: string }[] = [
  { value: 'write', label: 'Write' },
  { value: 'preview', label: 'Preview' },
];

const PANE_HEIGHT = 'min-h-[24rem] md:min-h-[32rem]';

interface MarkdownFieldProps {
  field: AnyFieldApi;
  id: string;
  label: string;
  placeholder: string;
  preview: { html: string | null; pending: boolean; schedule: (source: string) => void };
  previewTestId?: string;
}

export function MarkdownField(props: MarkdownFieldProps) {
  const { field, id, label, placeholder, preview, previewTestId } = props;
  const [pane, setPane] = useState<Pane>('write');
  const control = textControl(field);
  const hiddenUnless = (shown: Pane) => (pane === shown ? '' : 'max-2xl:hidden');

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <Label htmlFor={id}>{label}</Label>
        <Segmented
          aria-label="Editor view"
          className="2xl:hidden"
          options={PANES}
          value={pane}
          onValueChange={(value) => setPane(value as Pane)}
        />
      </div>
      <div className="grid gap-4 2xl:grid-cols-2">
        <Textarea
          {...control}
          id={id}
          placeholder={placeholder}
          onChange={(event) => {
            control.onChange(event);
            preview.schedule(event.target.value);
          }}
          className={`font-mono font-normal leading-relaxed ${PANE_HEIGHT} ${hiddenUnless('write')}`}
        />
        <section
          aria-label="Preview"
          aria-busy={preview.pending}
          className={`min-w-0 overflow-auto rounded-input bg-surface-2 px-4 py-3 ${PANE_HEIGHT} ${hiddenUnless('preview')}`}
        >
          {preview.html ? (
            <RenderedMarkup html={preview.html} testId={previewTestId} />
          ) : (
            <p className="m-0 text-ink-3">
              {preview.pending ? 'Rendering preview…' : 'Preview will appear here as you write.'}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
