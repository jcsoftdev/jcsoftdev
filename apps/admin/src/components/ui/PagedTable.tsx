import { Card, CardBody } from '@jcsoftdev/ui/containers/card';
import { Pagination } from '@jcsoftdev/ui/containers/pagination';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  type TableSort,
} from '@jcsoftdev/ui/containers/table';
import { ErrorState } from '@jcsoftdev/ui/states/error-state';
import { Skeleton } from '@jcsoftdev/ui/states/skeleton';
import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  type RowData,
  type SortingState,
  useReactTable,
} from '@tanstack/react-table';
import { type ReactNode, useState } from 'react';
import type { PagedList } from '../../lib/use-paged-list.js';

declare module '@tanstack/react-table' {
  interface ColumnMeta<TData extends RowData, TValue> {
    className?: string;
  }
}

interface PagedTableProps<Row> {
  list: PagedList<Row>;
  columns: ColumnDef<Row>[];
  empty: ReactNode;
}

export function PagedTable<Row>({ list, columns, empty }: PagedTableProps<Row>) {
  return (
    <Card className="overflow-hidden">
      <TableContent list={list} columns={columns} empty={empty} />
    </Card>
  );
}

function TableContent<Row>({ list, columns, empty }: PagedTableProps<Row>) {
  if (list.failed) {
    return (
      <ErrorState
        title={`Could not load ${list.noun}`}
        description="The API may be down. Your content is safe."
        onRetry={list.retry}
      />
    );
  }
  if (!list.rows) {
    return (
      <CardBody>
        <Skeleton variant="table" label={`Loading ${list.noun}`} />
      </CardBody>
    );
  }
  if (list.total === 0) return empty;
  return (
    <>
      <Rows rows={list.rows} columns={columns} />
      <Pagination
        className="border-t-divider"
        aria-label={`Pages of ${list.noun}`}
        total={list.total}
        page={list.page}
        pageSize={list.pageSize}
        pageSizeOptions={[list.pageSize]}
        onPageChange={list.goToPage}
        hideOnSinglePage
      />
    </>
  );
}

function toTableSort([sorted]: SortingState): TableSort | null {
  return sorted
    ? { columnId: sorted.id, direction: sorted.desc ? 'descending' : 'ascending' }
    : null;
}

function toSortingState(sort: TableSort | null): SortingState {
  return sort ? [{ id: sort.columnId, desc: sort.direction === 'descending' }] : [];
}

function Rows<Row>({ rows, columns }: { rows: Row[]; columns: ColumnDef<Row>[] }) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const table = useReactTable({
    data: rows,
    columns,
    state: { sorting },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <Table sort={toTableSort(sorting)} onSortChange={(sort) => setSorting(toSortingState(sort))}>
      <TableHead>
        {table.getHeaderGroups().map((group) => (
          <TableRow key={group.id} className="hover:bg-transparent">
            {group.headers.map(({ id, column, getContext }) => (
              <TableHeaderCell
                key={id}
                scope="col"
                columnId={column.id}
                sortable={column.getCanSort()}
                className={column.columnDef.meta?.className}
              >
                {column.getCanSort() ? (
                  flexRender(column.columnDef.header, getContext())
                ) : (
                  <span className="sr-only">
                    {flexRender(column.columnDef.header, getContext())}
                  </span>
                )}
              </TableHeaderCell>
            ))}
          </TableRow>
        ))}
      </TableHead>
      <TableBody>
        {table.getRowModel().rows.map((row) => (
          <TableRow key={row.id}>
            {row.getVisibleCells().map(({ id, column, getContext }) => (
              <TableCell key={id} className={column.columnDef.meta?.className}>
                {flexRender(column.columnDef.cell, getContext())}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
