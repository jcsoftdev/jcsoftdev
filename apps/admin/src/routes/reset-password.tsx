import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { AuthScreen } from '../components/AuthScreen.js';
import { NewPasswordForm } from '../components/NewPasswordForm.js';
import { buttonClass } from '../components/ui/Button.js';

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

  if (!token) {
    return (
      <AuthScreen
        title="This link no longer works"
        intro="Links work once and expire after 15 minutes."
      >
        <Link to="/forgot-password" className={`${buttonClass()} self-start`}>
          Get a new link
        </Link>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen title="Choose a password" intro="Saving it signs you out on every device.">
      <NewPasswordForm
        token={token}
        onSaved={() => navigate({ to: '/login', search: { passwordSaved: true }, replace: true })}
      />
    </AuthScreen>
  );
}
