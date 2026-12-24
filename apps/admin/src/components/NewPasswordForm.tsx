import { PasswordInput } from '@jcsoftdev/ui/forms/password-input';
import { Lock } from '@jcsoftdev/ui/icons';
import { useForm } from '@tanstack/react-form';
import { useMutation } from '@tanstack/react-query';
import { choosePassword } from '../lib/auth.js';
import { newPassword } from '../lib/validators.js';
import { AuthForm } from './ui/AuthForm.js';
import { FormField } from './ui/FormField.js';
import { textControl } from './ui/form-controls.js';

interface NewPasswordFormProps {
  token: string;
  onSaved: () => void;
}

export function NewPasswordForm({ token, onSaved }: NewPasswordFormProps) {
  const save = useMutation({ mutationFn: choosePassword, onSuccess: onSaved });
  const form = useForm({
    defaultValues: { newPassword: '' },
    onSubmit: ({ value }) => save.mutate({ ...value, token }),
  });

  return (
    <AuthForm
      title="Choose a password"
      description="Saving it signs you out on every device."
      onSubmit={form.handleSubmit}
      submitLabel="Save password"
      pendingLabel="Saving…"
      pending={save.isPending}
      error={save.error}
    >
      <form.Field name="newPassword" validators={{ onSubmit: newPassword }}>
        {(field) => (
          <FormField
            field={field}
            id="new-password"
            label="New password"
            hint="At least 12 characters. A short phrase is easy to remember."
          >
            <PasswordInput
              {...textControl(field)}
              size="lg"
              start={<Lock />}
              autoComplete="new-password"
            />
          </FormField>
        )}
      </form.Field>
    </AuthForm>
  );
}
