import { buttonClasses } from '@jcsoftdev/ui/atoms/button';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { AuthScreen } from '../components/AuthScreen.js';
import { NewPasswordForm } from '../components/NewPasswordForm.js';
import { AuthMessage } from '../components/ui/AuthForm.js';

export interface ResetSearch {
  token?: string;
}

export const Route = createFileRoute('/reset-password')({
  validateSearch: (search): ResetSearch =>
    typeof search.token === 'string' ? { token: search.token } : {},
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const { token } = Route.useSearch();

  return (
    <AuthScreen>
      {token ? (
        <NewPasswordForm
          token={token}
          onSaved={() => navigate({ to: '/login', search: { passwordSaved: true }, replace: true })}
        />
      ) : (
        <DeadLink />
      )}
    </AuthScreen>
  );
}

function DeadLink() {
  return (
    <AuthMessage
      title="This link no longer works"
      description="Links work once and expire after 15 minutes."
    >
      <Link
        to="/forgot-password"
        className={buttonClasses({ variant: 'primary', size: 'lg', block: true })}
      >
        Get a new link
      </Link>
    </AuthMessage>
  );
}
