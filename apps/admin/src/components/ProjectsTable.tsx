import { Button, buttonClasses } from '@jcsoftdev/ui/atoms/button';
import { RowActions } from '@jcsoftdev/ui/containers/row-actions';
import { Trash2 } from '@jcsoftdev/ui/icons';
import { EmptyState } from '@jcsoftdev/ui/states/empty-state';
import { Link } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { type Project, projectsClient } from '../lib/api.js';
import { formatMonth } from '../lib/format-date.js';
import { queryKeys } from '../lib/query.js';
import { useDeleteRow } from '../lib/use-delete-row.js';
import { usePagedList } from '../lib/use-paged-list.js';
import { DeleteDialog } from './ui/DeleteDialog.js';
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
      meta: { className: 'max-md:hidden tabular-nums' },
      cell: ({ row }) => row.original.featuredOrder ?? 'Not featured',
    },
    {
      accessorKey: 'startedAt',
      header: 'Started',
      meta: { className: 'max-md:hidden whitespace-nowrap' },
      cell: ({ row }) => (row.original.startedAt ? formatMonth(row.original.startedAt) : 'No date'),
    },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      meta: { className: 'w-px text-right' },
      cell: ({ row: { original: project } }) => {
        const name = project.name;
        return (
          <RowActions
            label={`More actions for ${name}`}
            primary={
              <Button asChild size="sm" className="max-sm:hidden">
                <Link to="/projects/$id/edit" params={{ id: project.id }}>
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
                onSelect: () => deletion.ask({ id: project.id, name }),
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
            title="No projects yet"
            description="Projects you add here appear in the Work section of the site."
            action={
              <Link to="/projects/new" className={buttonClasses({ variant: 'primary' })}>
                Add the first project
              </Link>
            }
          />
        }
      />
      <DeleteDialog deletion={deletion} />
    </>
  );
}
