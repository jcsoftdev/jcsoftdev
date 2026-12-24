import { keepPreviousData, type QueryKey, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { assertOkJson, type OkJsonResponse } from './assert-ok.js';

const PAGE_SIZE = 10;

interface PageOf<Row> {
  items: Row[];
  total: number;
}

interface PagedListOptions {
  noun: string;
  filters?: Record<string, string>;
  queryKey: (query: Record<string, string>) => QueryKey;
  fetchPage: (query: Record<string, string>) => Promise<OkJsonResponse>;
}

export interface PagedList<Row> {
  noun: string;
  rows: Row[] | undefined;
  total: number;
  page: number;
  pageSize: number;
  failed: boolean;
  goToPage: (page: number) => void;
  retry: () => void;
}

export function usePagedList<Row>(options: PagedListOptions): PagedList<Row> {
  const { noun, filters = {}, queryKey, fetchPage } = options;
  const [page, setPage] = useState(1);
  const query = { limit: String(PAGE_SIZE), offset: String((page - 1) * PAGE_SIZE), ...filters };

  const { data, isError, refetch } = useQuery<PageOf<Row>>({
    queryKey: queryKey(query),
    queryFn: async () => assertOkJson<PageOf<Row>>(await fetchPage(query), noun),
    placeholderData: keepPreviousData,
  });

  const total = data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (data && page > pageCount) setPage(pageCount);

  return {
    noun,
    rows: data?.items,
    total,
    page,
    pageSize: PAGE_SIZE,
    failed: isError && !data,
    goToPage: setPage,
    retry: () => void refetch(),
  };
}
