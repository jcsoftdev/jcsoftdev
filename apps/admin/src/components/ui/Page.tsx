import { Link } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';

export interface PageBack {
  to: '/posts' | '/projects' | '/experiences';
  label: string;
}

interface PageProps {
  title: string;
  action?: ReactNode;
  back?: PageBack;
  children: ReactNode;
}

export function Page({ title, action, back, children }: PageProps) {
  return (
    <main className="min-w-0 px-4 pt-6 pb-[calc(var(--tab-bar)+2rem)] sm:px-8 md:pt-10 lg:px-12">
      <div className="mx-auto w-full max-w-7xl">
        {back && (
          <Link
            to={back.to}
            className="-ml-1 mb-2 inline-flex items-center gap-1.5 rounded px-1 py-1 text-sm font-medium text-ink-muted hover:text-ink"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            {back.label}
          </Link>
        )}
        <div className="mb-6 flex min-h-10 flex-wrap items-center justify-between gap-3 md:mb-8">
          <h1 className="text-2xl leading-tight tracking-tight">{title}</h1>
          {action}
        </div>
        {children}
      </div>
    </main>
  );
}
