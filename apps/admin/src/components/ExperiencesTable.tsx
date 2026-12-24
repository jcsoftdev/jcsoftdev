import { Link } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { type Experience, experiencesClient } from '../lib/api.js';
import { formatPeriod } from '../lib/format-date.js';
import { queryKeys } from '../lib/query.js';
import { useDeleteRow } from '../lib/use-delete-row.js';
import { usePagedList } from '../lib/use-paged-list.js';
import { Alert } from './ui/Alert.js';
import { buttonClass } from './ui/Button.js';
import { ConfirmDelete } from './ui/ConfirmDelete.js';
import { EmptyState } from './ui/EmptyState.js';
import { PagedTable } from './ui/PagedTable.js';
import { RowTitle } from './ui/RowTitle.js';

export function ExperiencesTable() {
  const list = usePagedList<Experience>({
    noun: 'experiences',
    queryKey: queryKeys.experiences.list,
    fetchPage: experiencesClient.list,
  });
  const deletion = useDeleteRow({
    noun: 'experience',
    invalidates: queryKeys.experiences.all,
    remove: experiencesClient.delete,
  });

  const columns: ColumnDef<Experience>[] = [
    {
      accessorKey: 'company',
      header: 'Company',
      cell: ({ row: { original: experience } }) => (
        <RowTitle
          link={
            <Link to="/experiences/$id/edit" params={{ id: experience.id }}>
              {experience.company}
            </Link>
          }
        />
      ),
    },
    { accessorKey: 'role', header: 'Role' },
    {
      accessorKey: 'startedAt',
      header: 'Period',
      meta: { className: 'hidden md:table-cell whitespace-nowrap' },
      cell: ({ row }) => formatPeriod(row.original.startedAt, row.original.endedAt),
    },
    {
      accessorKey: 'displayOrder',
      header: 'Order',
      meta: { className: 'hidden lg:table-cell tabular-nums' },
    },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      meta: { className: 'w-px whitespace-nowrap text-right' },
      cell: ({ row: { original: experience } }) => (
        <div className="flex justify-end gap-2">
          <Link
            to="/experiences/$id/edit"
            params={{ id: experience.id }}
            className={`${buttonClass('secondary', 'sm')} max-sm:hidden`}
          >
            Edit
          </Link>
          <ConfirmDelete
            name={`${experience.role} at ${experience.company}`}
            pending={deletion.isPending}
            onConfirm={() => deletion.mutate(experience.id)}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      {deletion.error && <Alert>{deletion.error.message}</Alert>}
      <PagedTable
        list={list}
        columns={columns}
        empty={
          <EmptyState
            title="No experience yet"
            action={
              <Link to="/experiences/new" className={buttonClass()}>
                Add the first role
              </Link>
            }
          >
            Roles you add here appear in the Experience section of the site.
          </EmptyState>
        }
      />
    </div>
  );
}
