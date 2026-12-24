import { useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from '@tanstack/react-router';
import {
  BriefcaseBusiness,
  ExternalLink,
  FolderGit2,
  LayoutDashboard,
  LogOut,
  type LucideIcon,
  NotebookPen,
} from 'lucide-react';
import { useState } from 'react';
import { signOut } from '../lib/auth.js';
import { SITE_URL } from '../lib/site.js';
import { Brand } from './ui/Brand.js';

interface NavItem {
  to: '/dashboard' | '/posts' | '/projects' | '/experiences';
  label: string;
  icon: LucideIcon;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/posts', label: 'Posts', icon: NotebookPen },
  { to: '/projects', label: 'Projects', icon: FolderGit2 },
  { to: '/experiences', label: 'Experience', icon: BriefcaseBusiness },
];

const NAV_LINK =
  'flex items-center rounded-md font-medium text-ink-soft transition-colors duration-150 hover:text-ink aria-[current=page]:text-ink max-md:h-full max-md:flex-col max-md:justify-center max-md:gap-1 max-md:text-xs md:gap-3 md:px-3 md:py-2 md:hover:bg-line/60 md:aria-[current=page]:bg-action-soft [&[aria-current=page]_svg]:text-action';

const ACCOUNT_ACTION =
  'flex items-center gap-3 rounded-md font-medium text-ink-soft transition-colors duration-150 hover:text-ink disabled:opacity-55 max-md:size-10 max-md:justify-center md:px-3 md:py-2 md:hover:bg-line/60';

export function AdminNav({ email }: { email: string }) {
  return (
    <header className="flex items-center justify-between gap-4 max-md:border-b max-md:border-line max-md:px-4 max-md:py-2 md:sticky md:top-0 md:h-dvh md:flex-col md:items-stretch md:justify-start md:gap-8 md:bg-rail md:px-4 md:py-6">
      <Link to="/dashboard" className="flex rounded md:px-3">
        <Brand />
      </Link>
      <nav
        aria-label="Admin"
        className="max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-20 max-md:h-[var(--tab-bar)] max-md:border-t max-md:border-line max-md:bg-rail max-md:pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="max-md:grid max-md:h-full max-md:grid-cols-4 md:flex md:flex-col md:gap-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <Link to={to} className={NAV_LINK} activeProps={{ 'aria-current': 'page' }}>
                <Icon aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <Account email={email} />
    </header>
  );
}

function Account({ email }: { email: string }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      queryClient.clear();
      navigate({ to: '/login' });
    }
  }

  return (
    <div className="flex gap-1 md:mt-auto md:flex-col">
      <a href={SITE_URL} target="_blank" rel="noreferrer" className={ACCOUNT_ACTION}>
        <ExternalLink aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
        <span className="max-md:sr-only">View site</span>
      </a>
      <button
        type="button"
        onClick={handleSignOut}
        disabled={signingOut}
        className={ACCOUNT_ACTION}
      >
        <LogOut aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
        <span className="max-md:sr-only">{signingOut ? 'Signing out…' : 'Sign out'}</span>
      </button>
      <p className="mt-2 truncate border-t border-line px-3 pt-4 text-sm text-ink-muted max-md:hidden">
        {email}
      </p>
    </div>
  );
}
