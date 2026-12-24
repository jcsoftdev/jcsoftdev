import type { ReactNode } from 'react';
import { Alert } from './Alert.js';
import { Button } from './Button.js';

interface AuthFormProps {
  onSubmit: () => void;
  submitLabel: string;
  pendingLabel: string;
  pending: boolean;
  error: Error | null;
  children: ReactNode;
}

export function AuthForm(props: AuthFormProps) {
  const { onSubmit, submitLabel, pendingLabel, pending, error, children } = props;
  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onSubmit();
      }}
    >
      {children}
      {error && <Alert>{error.message}</Alert>}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? pendingLabel : submitLabel}
      </Button>
    </form>
  );
}
