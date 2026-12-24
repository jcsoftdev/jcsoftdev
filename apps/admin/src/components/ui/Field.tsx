import type { AnyFieldApi } from '@tanstack/react-form';
import { Eye, EyeOff } from 'lucide-react';
import { type InputHTMLAttributes, type ReactNode, useState } from 'react';

interface FieldShellProps {
  id: string;
  label: string;
  hint?: string | undefined;
  optional?: boolean | undefined;
  errors: unknown[];
  children: ReactNode;
}

function FieldShell({ id, label, hint, optional, errors, children }: FieldShellProps) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-semibold text-ink">
          {label}
        </label>
        {optional && <span className="text-xs text-ink-muted">Optional</span>}
      </div>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-ink-muted">
          {hint}
        </p>
      )}
      {errors.length > 0 && (
        <p id={`${id}-error`} className="text-sm font-medium text-danger">
          {errors.join(', ')}
        </p>
      )}
    </div>
  );
}

export interface FieldProps {
  field: AnyFieldApi;
  id: string;
  label: string;
  hint?: string | undefined;
  optional?: boolean | undefined;
}

function describedBy(id: string, hint: string | undefined, hasErrors: boolean): string | undefined {
  const ids = [hint && `${id}-hint`, hasErrors && `${id}-error`].filter(Boolean);
  return ids.length > 0 ? ids.join(' ') : undefined;
}

function controlProps({ field, id, hint }: Pick<FieldProps, 'field' | 'id' | 'hint'>) {
  const hasErrors = field.state.meta.errors.length > 0;
  return {
    id,
    name: field.name,
    value: field.state.value as string,
    onBlur: field.handleBlur,
    'aria-invalid': hasErrors,
    'aria-describedby': describedBy(id, hint, hasErrors),
  };
}

type TextFieldProps = FieldProps &
  Pick<
    InputHTMLAttributes<HTMLInputElement>,
    'type' | 'placeholder' | 'autoComplete' | 'inputMode' | 'spellCheck'
  >;

export function TextField({ field, id, label, hint, optional, ...input }: TextFieldProps) {
  return (
    <FieldShell {...{ id, label, hint, optional }} errors={field.state.meta.errors}>
      <input
        type="text"
        {...input}
        {...controlProps({ field, id, hint })}
        onChange={(event) => field.handleChange(event.target.value)}
        className="control"
      />
    </FieldShell>
  );
}

type PasswordFieldProps = FieldProps & {
  autoComplete: 'current-password' | 'new-password';
};

export function PasswordField({ field, id, label, hint, autoComplete }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;

  return (
    <FieldShell {...{ id, label, hint }} errors={field.state.meta.errors}>
      <div className="relative">
        <input
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          {...controlProps({ field, id, hint })}
          onChange={(event) => field.handleChange(event.target.value)}
          className="control pr-11"
        />
        <button
          type="button"
          aria-label={visible ? 'Hide characters' : 'Show characters'}
          onClick={() => setVisible((current) => !current)}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-md text-ink-muted hover:text-ink"
        >
          <Icon aria-hidden="true" className="size-4.5" />
        </button>
      </div>
    </FieldShell>
  );
}

type TextAreaFieldProps = FieldProps & { placeholder?: string; rows?: number };

export function TextAreaField({
  field,
  id,
  label,
  hint,
  optional,
  placeholder,
  rows = 4,
}: TextAreaFieldProps) {
  return (
    <FieldShell {...{ id, label, hint, optional }} errors={field.state.meta.errors}>
      <textarea
        rows={rows}
        placeholder={placeholder}
        {...controlProps({ field, id, hint })}
        onChange={(event) => field.handleChange(event.target.value)}
        className="control resize-y"
      />
    </FieldShell>
  );
}

type SelectFieldProps = FieldProps & { options: { value: string; label: string }[] };

export function SelectField({ field, id, label, hint, options }: SelectFieldProps) {
  return (
    <FieldShell {...{ id, label, hint }} errors={field.state.meta.errors}>
      <select
        {...controlProps({ field, id, hint })}
        onChange={(event) => field.handleChange(event.target.value)}
        className="control"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}
