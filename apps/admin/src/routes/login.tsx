import { Banner } from '@jcsoftdev/ui/containers/banner';
import { createFileRoute, Link, redirect, useNavigate } from '@tanstack/react-router';
import { AuthScreen } from '../components/AuthScreen.js';
import { LoginForm } from '../components/LoginForm.js';
import { authLink } from '../components/ui/auth-link.js';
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
    <AuthScreen>
      <LoginForm
        notice={passwordSaved && <Banner tone="success">Password saved. Sign in with it.</Banner>}
        help={
          <Link to="/forgot-password" className={authLink}>
            No password yet, or forgot it?
          </Link>
        }
        onSignedIn={() => navigate({ to: '/dashboard' })}
      />
    </AuthScreen>
  );
}
