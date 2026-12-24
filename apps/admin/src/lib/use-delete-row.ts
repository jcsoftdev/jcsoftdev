import type { ConfirmResult } from '@jcsoftdev/ui/containers/confirm-action';
import { toast } from '@jcsoftdev/ui/overlays/toaster';
import { type QueryKey, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { assertOk, type OkJsonResponse } from './assert-ok.js';

interface DeletableRow {
  id: string;
  name: string;
}

interface DeleteRowOptions {
  noun: string;
  invalidates: QueryKey;
  remove: (id: string) => Promise<OkJsonResponse>;
}

export interface RowDeletion {
  target: DeletableRow | null;
  ask: (row: DeletableRow) => void;
  dismiss: () => void;
  confirm: () => Promise<ConfirmResult>;
}

export function useDeleteRow({ noun, invalidates, remove }: DeleteRowOptions): RowDeletion {
  const queryClient = useQueryClient();
  const [target, setTarget] = useState<DeletableRow | null>(null);

  async function confirm(): Promise<ConfirmResult> {
    if (!target) return { ok: true };
    try {
      await assertOk(await remove(target.id), `Could not delete the ${noun}.`);
    } catch (failure) {
      return { ok: false, error: (failure as Error).message };
    }
    await queryClient.invalidateQueries({ queryKey: invalidates });
    toast.success(`${target.name} deleted`);
    return { ok: true };
  }

  return { target, ask: setTarget, dismiss: () => setTarget(null), confirm };
}
