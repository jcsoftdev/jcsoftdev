import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Alert } from './Alert.js';
import { Button } from './Button.js';
import { Page, type PageBack } from './Page.js';

interface RecordPageProps<Item> {
  title: string;
  back: PageBack;
  noun: string;
  query: UseQueryResult<Item>;
  children: (item: Item) => ReactNode;
}

export function RecordPage<Item>({ title, back, noun, query, children }: RecordPageProps<Item>) {
  const missing = query.data === undefined;

  return (
    <Page title={title} back={back}>
      {missing && !query.isError && <FormSkeleton noun={noun} />}
      {missing && query.isError && (
        <div className="flex flex-col items-start gap-4">
          <Alert>Could not load this {noun}. It may have been deleted, or the API is down.</Alert>
          <Button variant="secondary" onClick={() => query.refetch()}>
            Try again
          </Button>
        </div>
      )}
      {query.data !== undefined && children(query.data)}
    </Page>
  );
}

function FormSkeleton({ noun }: { noun: string }) {
  return (
    <div role="status" className="flex flex-col gap-6">
      <span className="sr-only">Loading {noun}</span>
      <div className="skeleton h-10 w-full" />
      <div className="skeleton h-10 w-2/3" />
      <div className="skeleton h-72 w-full" />
    </div>
  );
}
