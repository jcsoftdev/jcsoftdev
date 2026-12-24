import { useForm } from '@tanstack/react-form';
import { useMutation } from '@tanstack/react-query';
import { choosePassword } from '../lib/auth.js';
import { newPassword } from '../lib/validators.js';
import { AuthForm } from './ui/AuthForm.js';
import { PasswordField } from './ui/Field.js';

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
      onSubmit={form.handleSubmit}
      submitLabel="Save password"
      pendingLabel="Saving…"
      pending={save.isPending}
      error={save.error}
    >
      <form.Field name="newPassword" validators={{ onSubmit: newPassword }}>
        {(field) => (
          <PasswordField
            field={field}
            id="new-password"
            label="New password"
            hint="At least 12 characters. A short phrase is easy to remember."
            autoComplete="new-password"
          />
        )}
      </form.Field>
    </AuthForm>
  );
}
