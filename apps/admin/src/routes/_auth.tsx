import { createFileRoute, Outlet, redirect } from '@tanstack/react-router';
import { AdminShell } from '../components/AdminShell.js';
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
    <AdminShell email={session.user.email}>
      <Outlet />
    </AdminShell>
  );
}
