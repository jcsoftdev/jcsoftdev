import type { ReactNode } from 'react';

export function RowTitle({ link, detail }: { link: ReactNode; detail?: string }) {
  return (
    <div className="flex min-w-0 flex-col [&_a]:font-semibold [&_a]:text-ink [&_a:hover]:text-action max-sm:[&_a]:underline max-sm:[&_a]:decoration-line-strong max-sm:[&_a]:underline-offset-4">
      {link}
      {detail && <span className="font-mono text-xs wrap-anywhere text-ink-muted">{detail}</span>}
    </div>
  );
}
