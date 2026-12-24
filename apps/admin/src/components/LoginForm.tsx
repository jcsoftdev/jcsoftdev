import { useForm } from '@tanstack/react-form';
import { useMutation } from '@tanstack/react-query';
import { signIn } from '../lib/auth.js';
import { email, required } from '../lib/validators.js';
import { AuthForm } from './ui/AuthForm.js';
import { PasswordField, TextField } from './ui/Field.js';

export function LoginForm({ onSignedIn }: { onSignedIn: () => void }) {
  const attempt = useMutation({ mutationFn: signIn, onSuccess: onSignedIn });
  const form = useForm({
    defaultValues: { email: '', password: '' },
    onSubmit: ({ value }) => attempt.mutate({ ...value, email: value.email.trim() }),
  });

  return (
    <AuthForm
      onSubmit={form.handleSubmit}
      submitLabel="Sign in"
      pendingLabel="Signing in…"
      pending={attempt.isPending}
      error={attempt.error}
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
      <form.Field name="password" validators={{ onSubmit: required('Password') }}>
        {(field) => (
          <PasswordField
            field={field}
            id="password"
            label="Password"
            autoComplete="current-password"
          />
        )}
      </form.Field>
    </AuthForm>
  );
}
