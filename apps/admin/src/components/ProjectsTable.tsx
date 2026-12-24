import { Link } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { type Project, projectsClient } from '../lib/api.js';
import { formatMonth } from '../lib/format-date.js';
import { queryKeys } from '../lib/query.js';
import { useDeleteRow } from '../lib/use-delete-row.js';
import { usePagedList } from '../lib/use-paged-list.js';
import { Alert } from './ui/Alert.js';
import { buttonClass } from './ui/Button.js';
import { ConfirmDelete } from './ui/ConfirmDelete.js';
import { EmptyState } from './ui/EmptyState.js';
import { PagedTable } from './ui/PagedTable.js';
import { RowTitle } from './ui/RowTitle.js';

export function ProjectsTable() {
  const list = usePagedList<Project>({
    noun: 'projects',
    queryKey: queryKeys.projects.list,
    fetchPage: projectsClient.list,
  });
  const deletion = useDeleteRow({
    noun: 'project',
    invalidates: queryKeys.projects.all,
    remove: projectsClient.delete,
  });

  const columns: ColumnDef<Project>[] = [
    {
      accessorKey: 'name',
      header: 'Name',
      cell: ({ row: { original: project } }) => (
        <RowTitle
          link={
            <Link to="/projects/$id/edit" params={{ id: project.id }}>
              {project.name}
            </Link>
          }
          detail={project.slug}
        />
      ),
    },
    {
      accessorKey: 'featuredOrder',
      header: 'Order',
      meta: { className: 'hidden md:table-cell tabular-nums' },
      cell: ({ row }) => row.original.featuredOrder ?? 'Not featured',
    },
    {
      accessorKey: 'startedAt',
      header: 'Started',
      meta: { className: 'hidden md:table-cell whitespace-nowrap' },
      cell: ({ row }) => (row.original.startedAt ? formatMonth(row.original.startedAt) : 'No date'),
    },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      meta: { className: 'w-px whitespace-nowrap text-right' },
      cell: ({ row: { original: project } }) => (
        <div className="flex justify-end gap-2">
          <Link
            to="/projects/$id/edit"
            params={{ id: project.id }}
            className={`${buttonClass('secondary', 'sm')} max-sm:hidden`}
          >
            Edit
          </Link>
          <ConfirmDelete
            name={project.name}
            pending={deletion.isPending}
            onConfirm={() => deletion.mutate(project.id)}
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
            title="No projects yet"
            action={
              <Link to="/projects/new" className={buttonClass()}>
                Add the first project
              </Link>
            }
          >
            Projects you add here appear in the Work section of the site.
          </EmptyState>
        }
      />
    </div>
  );
}
