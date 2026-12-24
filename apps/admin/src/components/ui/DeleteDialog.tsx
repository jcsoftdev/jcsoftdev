import { AlertDialog } from '@jcsoftdev/ui/overlays/alert-dialog';
import type { RowDeletion } from '../../lib/use-delete-row.js';

export function DeleteDialog({ deletion }: { deletion: RowDeletion }) {
  const { target, dismiss, confirm } = deletion;
  if (!target) return null;

  return (
    <AlertDialog
      open
      onOpenChange={(open) => {
        if (!open) dismiss();
      }}
      tone="danger"
      title={`Delete ${target.name}?`}
      description="It disappears from the site and cannot be recovered."
      cancelLabel="Keep"
      confirmLabel="Delete forever"
      onConfirm={confirm}
    />
  );
}
