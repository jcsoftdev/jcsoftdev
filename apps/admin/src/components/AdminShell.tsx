import { LayoutDashboard, LayoutGrid, PenLine, ScrollText } from '@jcsoftdev/ui/icons';
import { Toaster } from '@jcsoftdev/ui/overlays/toaster';
import { AppShell, useAppShell } from '@jcsoftdev/ui/shell/app-shell';
import { BottomNav, type BottomNavLinkProps } from '@jcsoftdev/ui/shell/bottom-nav';
import { Sidebar, type SidebarItem } from '@jcsoftdev/ui/shell/sidebar';
import { Topbar } from '@jcsoftdev/ui/shell/topbar';
import { Link, useRouterState } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { AccountMenu } from './AccountMenu.js';
import { Brand } from './ui/Brand.js';

const NAV_GROUPS = [
  {
    id: 'overview',
    label: 'Overview',
    items: [{ id: 'dashboard', label: 'Dashboard', href: '/dashboard', icon: <LayoutDashboard /> }],
  },
  {
    id: 'content',
    label: 'Site content',
    items: [
      { id: 'posts', label: 'Posts', href: '/posts', icon: <PenLine /> },
      { id: 'projects', label: 'Projects', href: '/projects', icon: <LayoutGrid /> },
      { id: 'experiences', label: 'Experience', href: '/experiences', icon: <ScrollText /> },
    ],
  },
];

function renderLink({ href, ...link }: BottomNavLinkProps) {
  return <Link to={href} {...link} />;
}

function useNavGroups() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const markActive = (item: SidebarItem) => ({ ...item, active: pathname.startsWith(item.href) });
  return NAV_GROUPS.map((group) => ({ ...group, items: group.items.map(markActive) }));
}

export function AdminShell({ email, children }: { email: string; children: ReactNode }) {
  const groups = useNavGroups();

  return (
    <AppShell
      className="min-h-dvh"
      bottomBar={
        <BottomNav
          ariaLabel="Admin"
          items={groups.flatMap((group) => group.items)}
          renderLink={renderLink}
        />
      }
    >
      <Sidebar
        ariaLabel="Admin"
        groups={groups}
        renderLink={renderLink}
        header={<HomeLink />}
        footer={<AccountMenu email={email} />}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <PhoneTopbar email={email} />
        <main className="min-w-0 flex-1">{children}</main>
      </div>
      <Toaster offset={{ y: 'calc(var(--app-bottom-bar, 0px) + 1rem)' }} />
    </AppShell>
  );
}

function PhoneTopbar({ email }: { email: string }) {
  if (!useAppShell()?.compact) return null;
  return (
    <Topbar
      start={<HomeLink className="-ml-2.5" />}
      end={<AccountMenu email={email} avatarOnly />}
    />
  );
}

function HomeLink({ className = '' }: { className?: string }) {
  return (
    <Link
      to="/dashboard"
      className={`self-start rounded-control px-2.5 py-1 text-ink ${className}`}
    >
      <Brand />
    </Link>
  );
}
