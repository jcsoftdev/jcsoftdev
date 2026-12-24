import { Page as KitPage } from '@jcsoftdev/ui/containers/page';
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderBack,
  PageHeaderLede,
  PageHeaderTitle,
} from '@jcsoftdev/ui/containers/page-header';
import { ChevronLeft } from '@jcsoftdev/ui/icons';
import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';

export interface PageBack {
  to: '/posts' | '/projects' | '/experiences';
  label: string;
}

interface PageProps {
  title: string;
  lede?: string;
  action?: ReactNode;
  back?: PageBack;
  children: ReactNode;
}

export function Page({ title, lede, action, back, children }: PageProps) {
  return (
    <KitPage className="mx-auto max-w-page-w px-4 py-6 sm:px-7 sm:py-8">
      <PageHeader
        back={
          back && (
            <PageHeaderBack asChild>
              <Link to={back.to}>
                <ChevronLeft aria-hidden="true" className="size-4" />
                {back.label}
              </Link>
            </PageHeaderBack>
          )
        }
      >
        <div>
          <PageHeaderTitle>{title}</PageHeaderTitle>
          {lede && <PageHeaderLede>{lede}</PageHeaderLede>}
        </div>
        {action && <PageHeaderActions>{action}</PageHeaderActions>}
      </PageHeader>
      {children}
    </KitPage>
  );
}
