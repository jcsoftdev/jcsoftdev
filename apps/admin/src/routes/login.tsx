import { createFileRoute, Link, redirect, useNavigate } from '@tanstack/react-router';
import { CircleCheck } from 'lucide-react';
import { AuthScreen } from '../components/AuthScreen.js';
import { LoginForm } from '../components/LoginForm.js';
import { textLink } from '../components/ui/text-link.js';
import { getSession } from '../lib/auth.js';

export interface LoginSearch {
  passwordSaved?: boolean;
}

export const Route = createFileRoute('/login')({
  validateSearch: (search): LoginSearch =>
    search.passwordSaved === true ? { passwordSaved: true } : {},
  beforeLoad: async () => {
    if (await getSession()) throw redirect({ to: '/dashboard' });
  },
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const { passwordSaved } = Route.useSearch();

  return (
    <AuthScreen title="Sign in">
      {passwordSaved && (
        <p role="status" className="flex items-start gap-2 rounded-md bg-rail px-3 py-2 text-ink">
          <CircleCheck aria-hidden="true" className="mt-0.5 size-4.5 shrink-0 text-published" />
          Password saved. Sign in with it.
        </p>
      )}
      <LoginForm onSignedIn={() => navigate({ to: '/dashboard' })} />
      <p>
        No password yet, or forgot it?{' '}
        <Link to="/forgot-password" className={textLink}>
          Get a link by email
        </Link>
      </p>
    </AuthScreen>
  );
}
