import { Input } from '@jcsoftdev/ui/forms/input';
import { Mail } from '@jcsoftdev/ui/icons';
import { useForm } from '@tanstack/react-form';
import { useMutation } from '@tanstack/react-query';
import { emailPasswordLink } from '../lib/auth.js';
import { email } from '../lib/validators.js';
import { AuthForm } from './ui/AuthForm.js';
import { FormField } from './ui/FormField.js';
import { textControl } from './ui/form-controls.js';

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
      title="Choose a password"
      description="We will email you a link to set a new password for the admin."
      onSubmit={form.handleSubmit}
      submitLabel="Email me the link"
      pendingLabel="Sending…"
      pending={request.isPending}
      error={request.error}
    >
      <form.Field name="email" validators={{ onSubmit: email }}>
        {(field) => (
          <FormField field={field} id="email" label="Email">
            <Input
              {...textControl(field)}
              type="email"
              size="lg"
              start={<Mail />}
              autoComplete="username"
              spellCheck={false}
            />
          </FormField>
        )}
      </form.Field>
    </AuthForm>
  );
}
