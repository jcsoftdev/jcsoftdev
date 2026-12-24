import { type QueryKey, useMutation, useQueryClient } from '@tanstack/react-query';
import { assertOk, type OkJsonResponse } from './assert-ok.js';

interface DeleteRowOptions {
  noun: string;
  invalidates: QueryKey;
  remove: (id: string) => Promise<OkJsonResponse>;
}

export function useDeleteRow({ noun, invalidates, remove }: DeleteRowOptions) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => assertOk(await remove(id), `Could not delete the ${noun}.`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: invalidates }),
  });
}
