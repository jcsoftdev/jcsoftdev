import { useForm } from '@tanstack/react-form';
import { useMutation } from '@tanstack/react-query';
import { emailPasswordLink } from '../lib/auth.js';
import { email } from '../lib/validators.js';
import { AuthForm } from './ui/AuthForm.js';
import { TextField } from './ui/Field.js';

export function PasswordLinkForm({ onSent }: { onSent: (email: string) => void }) {
  const request = useMutation({
    mutationFn: emailPasswordLink,
    onSuccess: (_result, address) => onSent(address),
  });
  const form = useForm({
    defaultValues: { email: '' },
    onSubmit: ({ value }) => request.mutate(value.email.trim()),
  });

  return (
    <AuthForm
      onSubmit={form.handleSubmit}
      submitLabel="Email me the link"
      pendingLabel="Sending…"
      pending={request.isPending}
      error={request.error}
    >
      <form.Field name="email" validators={{ onSubmit: email }}>
        {(field) => (
          <TextField
            field={field}
            id="email"
            label="Email"
            type="email"
            autoComplete="username"
            spellCheck={false}
          />
        )}
      </form.Field>
    </AuthForm>
  );
}
