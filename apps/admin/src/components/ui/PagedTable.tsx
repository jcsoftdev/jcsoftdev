import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  type Header,
  type RowData,
  type SortDirection,
  useReactTable,
} from '@tanstack/react-table';
import { ArrowDown, ArrowUp } from 'lucide-react';
import type { ReactNode } from 'react';
import type { PagedList } from '../../lib/use-paged-list.js';
import { Alert } from './Alert.js';
import { Button } from './Button.js';

declare module '@tanstack/react-table' {
  interface ColumnMeta<TData extends RowData, TValue> {
    className?: string;
  }
}

const SKELETON_ROWS = ['first', 'second', 'third', 'fourth'];

const ARIA_SORT: Record<SortDirection, 'ascending' | 'descending'> = {
  asc: 'ascending',
  desc: 'descending',
};

interface PagedTableProps<Row> {
  list: PagedList<Row>;
  columns: ColumnDef<Row>[];
  empty: ReactNode;
}

export function PagedTable<Row>({ list, columns, empty }: PagedTableProps<Row>) {
  if (list.failed) {
    return (
      <div className="flex flex-col items-start gap-4">
        <Alert>Failed to load {list.noun}.</Alert>
        <Button variant="secondary" onClick={list.retry}>
          Try again
        </Button>
      </div>
    );
  }
  if (!list.rows) return <TableSkeleton noun={list.noun} />;
  if (list.total === 0) return empty;
  return (
    <>
      <Table rows={list.rows} columns={columns} />
      <Pager list={list} />
    </>
  );
}

function Table<Row>({ rows, columns }: { rows: Row[]; columns: ColumnDef<Row>[] }) {
  const table = useReactTable({
    data: rows,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <table className="w-full border-collapse">
      <thead>
        {table.getHeaderGroups().map((group) => (
          <tr key={group.id} className="border-b border-line-strong">
            {group.headers.map((header) => (
              <HeaderCell key={header.id} header={header} />
            ))}
          </tr>
        ))}
      </thead>
      <tbody>
        {table.getRowModel().rows.map((row) => (
          <tr key={row.id} className="border-b border-line transition-colors hover:bg-rail">
            {row.getVisibleCells().map((cell) => (
              <td
                key={cell.id}
                className={`px-2 py-3 align-middle first:pl-0 last:pr-0 sm:px-3 ${cell.column.columnDef.meta?.className ?? ''}`}
              >
                {flexRender(cell.column.columnDef.cell, cell.getContext())}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function HeaderCell<Row>({ header }: { header: Header<Row, unknown> }) {
  const { column } = header;
  const sorted = column.getIsSorted();
  const label = flexRender(column.columnDef.header, header.getContext());
  const Arrow = sorted === 'desc' ? ArrowDown : ArrowUp;

  return (
    <th
      scope="col"
      aria-sort={sorted ? ARIA_SORT[sorted] : undefined}
      className={`px-2 py-2 text-left text-sm font-semibold text-ink-muted first:pl-0 last:pr-0 sm:px-3 ${column.columnDef.meta?.className ?? ''}`}
    >
      {column.getCanSort() ? (
        <button
          type="button"
          onClick={column.getToggleSortingHandler()}
          className="inline-flex items-center gap-1 rounded hover:text-ink"
        >
          {label}
          <Arrow aria-hidden="true" className={`size-3.5 ${sorted ? '' : 'invisible'}`} />
        </button>
      ) : (
        <span className="sr-only">{label}</span>
      )}
    </th>
  );
}

function Pager<Row>({ list }: { list: PagedList<Row> }) {
  const { page, pageCount, total, noun, goToPage } = list;
  if (pageCount === 1) return null;

  return (
    <nav aria-label={`Pages of ${noun}`} className="mt-4 flex items-center justify-between gap-4">
      <p className="text-sm text-ink-muted">
        Page {page + 1} of {pageCount}, {total} {noun}
      </p>
      <div className="flex gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={page === 0}
          onClick={() => goToPage(page - 1)}
        >
          Previous
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={page >= pageCount - 1}
          onClick={() => goToPage(page + 1)}
        >
          Next
        </Button>
      </div>
    </nav>
  );
}

function TableSkeleton({ noun }: { noun: string }) {
  return (
    <div role="status">
      <span className="sr-only">Loading {noun}</span>
      {SKELETON_ROWS.map((row) => (
        <div key={row} className="flex items-center gap-6 border-b border-line py-4">
          <div className="skeleton h-4 w-2/5" />
          <div className="skeleton h-4 w-1/5" />
          <div className="skeleton ml-auto h-4 w-16" />
        </div>
      ))}
    </div>
  );
}
