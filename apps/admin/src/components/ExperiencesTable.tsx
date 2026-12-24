import { Button, buttonClasses } from '@jcsoftdev/ui/atoms/button';
import { RowActions } from '@jcsoftdev/ui/containers/row-actions';
import { Trash2 } from '@jcsoftdev/ui/icons';
import { EmptyState } from '@jcsoftdev/ui/states/empty-state';
import { Link } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { type Experience, experiencesClient } from '../lib/api.js';
import { formatPeriod } from '../lib/format-date.js';
import { queryKeys } from '../lib/query.js';
import { useDeleteRow } from '../lib/use-delete-row.js';
import { usePagedList } from '../lib/use-paged-list.js';
import { DeleteDialog } from './ui/DeleteDialog.js';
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
      meta: { className: 'max-md:hidden whitespace-nowrap' },
      cell: ({ row }) => formatPeriod(row.original.startedAt, row.original.endedAt),
    },
    {
      accessorKey: 'displayOrder',
      header: 'Order',
      meta: { className: 'max-lg:hidden tabular-nums' },
    },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      meta: { className: 'w-px text-right' },
      cell: ({ row: { original: experience } }) => {
        const name = `${experience.role} at ${experience.company}`;
        return (
          <RowActions
            label={`More actions for ${name}`}
            primary={
              <Button asChild size="sm" className="max-sm:hidden">
                <Link to="/experiences/$id/edit" params={{ id: experience.id }}>
                  Edit
                </Link>
              </Button>
            }
            items={[
              {
                id: 'delete',
                label: 'Delete',
                icon: <Trash2 />,
                tone: 'danger',
                onSelect: () => deletion.ask({ id: experience.id, name }),
              },
            ]}
          />
        );
      },
    },
  ];

  return (
    <>
      <PagedTable
        list={list}
        columns={columns}
        empty={
          <EmptyState
            icon="inbox"
            title="No experience yet"
            description="Roles you add here appear in the Experience section of the site."
            action={
              <Link to="/experiences/new" className={buttonClasses({ variant: 'primary' })}>
                Add the first role
              </Link>
            }
          />
        }
      />
      <DeleteDialog deletion={deletion} />
    </>
  );
}
