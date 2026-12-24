import { Avatar } from '@jcsoftdev/ui/atoms/avatar';
import { ChevronsUpDown, ExternalLink, LogOut } from '@jcsoftdev/ui/icons';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@jcsoftdev/ui/overlays/dropdown-menu';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { signOut } from '../lib/auth.js';
import { SITE_URL } from '../lib/site.js';

const MENU_ICON = 'size-4 text-ink-3';

interface AccountMenuProps {
  email: string;
  avatarOnly?: boolean;
}

export function AccountMenu({ email, avatarOnly = false }: AccountMenuProps) {
  const leave = useSignOut();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Account, ${email}`}
          className="flex min-h-(--touch-target) min-w-0 max-w-full cursor-pointer items-center gap-2.5 rounded-control p-1.5 text-left text-ink-2 text-meta hover:bg-surface-2 hover:text-ink"
        >
          <Avatar name={email} decorative highlighted />
          {!avatarOnly && (
            <>
              <span className="min-w-0 flex-1 truncate">{email}</span>
              <ChevronsUpDown aria-hidden="true" className="size-4 shrink-0 text-ink-3" />
            </>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={avatarOnly ? 'end' : 'start'} className="min-w-52">
        <DropdownMenuItem asChild>
          <a href={SITE_URL} target="_blank" rel="noreferrer">
            <ExternalLink aria-hidden="true" className={MENU_ICON} />
            View site
          </a>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={leave}>
          <LogOut aria-hidden="true" className={MENU_ICON} />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function useSignOut() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return async () => {
    try {
      await signOut();
    } finally {
      queryClient.clear();
      navigate({ to: '/login' });
    }
  };
}
