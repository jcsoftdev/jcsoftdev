import type { ReactNode } from 'react';

interface RowTitleProps {
  link: ReactNode;
  detail?: string;
}

export function RowTitle({ link, detail }: RowTitleProps) {
  return (
    <div className="min-w-0 [&_a:hover]:text-accent-ink [&_a]:font-semibold [&_a]:text-body [&_a]:text-ink">
      {link}
      {detail && <p className="m-0 line-clamp-1 text-ink-3 text-meta wrap-anywhere">{detail}</p>}
    </div>
  );
}
