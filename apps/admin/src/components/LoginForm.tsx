import { LoginForm as KitLoginForm, type LoginValues } from '@jcsoftdev/ui/auth/login-form';
import { UiStringsProvider } from '@jcsoftdev/ui/i18n';
import type { ReactNode } from 'react';
import { signIn } from '../lib/auth.js';
import { email } from '../lib/validators.js';

const EMAIL_ONLY_STRINGS = { enterIdentifier: 'Enter your email.' };

interface LoginFormProps {
  notice?: ReactNode;
  help: ReactNode;
  onSignedIn: () => void;
}

export function LoginForm({ notice, help, onSignedIn }: LoginFormProps) {
  async function handleSubmit({ identifier, password }: LoginValues) {
    const invalid = email({ value: identifier });
    if (invalid) throw new Error(invalid);
    await signIn({ email: identifier.trim(), password });
    onSignedIn();
  }

  return (
    <UiStringsProvider strings={EMAIL_ONLY_STRINGS}>
      <KitLoginForm onSubmit={handleSubmit}>
        <KitLoginForm.Header title="Sign in" description="Manage what jcsoftdev.com shows." />
        {notice}
        <KitLoginForm.Error />
        <KitLoginForm.Identifier label="Email" />
        <KitLoginForm.Password forgot={help} />
        <KitLoginForm.Submit />
      </KitLoginForm>
    </UiStringsProvider>
  );
}
