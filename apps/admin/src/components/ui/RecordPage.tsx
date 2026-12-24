import { Card, CardBody } from '@jcsoftdev/ui/containers/card';
import { ErrorState } from '@jcsoftdev/ui/states/error-state';
import { Skeleton } from '@jcsoftdev/ui/states/skeleton';
import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Page, type PageBack } from './Page.js';

interface RecordPageProps<Item> {
  title: string;
  back: PageBack;
  noun: string;
  query: UseQueryResult<Item>;
  children: (item: Item) => ReactNode;
}

export function RecordPage<Item>({ title, back, noun, query, children }: RecordPageProps<Item>) {
  return (
    <Page title={title} back={back}>
      {query.data === undefined ? <Unavailable noun={noun} query={query} /> : children(query.data)}
    </Page>
  );
}

function Unavailable<Item>({ noun, query }: Pick<RecordPageProps<Item>, 'noun' | 'query'>) {
  return (
    <Card>
      <CardBody>
        {query.isError ? (
          <ErrorState
            title={`Could not load this ${noun}`}
            description="It may have been deleted, or the API is down."
            onRetry={() => void query.refetch()}
          />
        ) : (
          <Skeleton variant="table" rows={6} label={`Loading ${noun}`} />
        )}
      </CardBody>
    </Card>
  );
}
