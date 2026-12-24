import type { ReactNode } from 'react';

interface EmptyStateProps {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}

export function EmptyState({ title, children, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-start gap-1 rounded-lg bg-rail px-5 py-6">
      <p className="font-semibold text-ink">{title}</p>
      <p className="max-w-[60ch]">{children}</p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
