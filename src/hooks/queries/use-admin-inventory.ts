"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AdjustBatchInput,
  InventoryBatchFilters,
  ReceiveBatchInput,
} from "@/services/interfaces/inventory-service";
import { getInventoryService } from "@/services/inventory.service";

export function useInventoryBatchesQuery(filters?: InventoryBatchFilters) {
  return useQuery({
    queryKey: ["admin", "batches", filters ?? {}],
    queryFn: () => getInventoryService().listBatches(filters),
    staleTime: 30 * 1000,
  });
}

export function useReceiveBatchMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ReceiveBatchInput) =>
      getInventoryService().receiveBatch(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "batches"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });
}

export function useAdjustBatchMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: AdjustBatchInput) =>
      getInventoryService().adjustBatch(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "batches"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });
}
