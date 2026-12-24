import { createFileRoute, Outlet, redirect } from '@tanstack/react-router';
import { AdminNav } from '../components/AdminNav.js';
import { getSession } from '../lib/auth.js';

export const Route = createFileRoute('/_auth')({
  beforeLoad: async () => {
    const session = await getSession();
    if (!session) {
      throw redirect({ to: '/login' });
    }
    return { session };
  },
  component: AuthLayout,
});

function AuthLayout() {
  const { session } = Route.useRouteContext();
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[15rem_minmax(0,1fr)]">
      <AdminNav email={session.user.email} />
      <Outlet />
    </div>
  );
}
