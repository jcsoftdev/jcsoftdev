import { Field, type FieldProps } from '@jcsoftdev/ui/forms/field';
import type { AnyFieldApi } from '@tanstack/react-form';

interface FormFieldProps extends Omit<FieldProps, 'error'> {
  field: AnyFieldApi;
}

export function FormField({ field, ...props }: FormFieldProps) {
  return <Field {...props} error={field.state.meta.errors.join(', ') || null} />;
}
