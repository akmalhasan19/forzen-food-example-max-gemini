import type {
  AdjustBatchInput,
  IInventoryService,
  InventoryBatchFilters,
  ReceiveBatchInput,
} from "@/services/interfaces/inventory-service";
import type { InventoryBatch } from "@/types/domain";
import { apiFetch } from "./http-client";

export class SupabaseInventoryRepository implements IInventoryService {
  async listBatches(
    filters?: InventoryBatchFilters
  ): Promise<InventoryBatch[]> {
    const params = new URLSearchParams();
    if (filters?.productId) {
      params.set("productId", filters.productId);
    }
    if (filters?.expiryFilter && filters.expiryFilter !== "all") {
      params.set("expiryFilter", filters.expiryFilter);
    }
    if (filters?.status && filters.status !== "all") {
      params.set("status", filters.status);
    }
    const qs = params.toString();
    return apiFetch<InventoryBatch[]>(
      `/api/admin/inventory/batches${qs ? `?${qs}` : ""}`
    );
  }

  async receiveBatch(input: ReceiveBatchInput): Promise<InventoryBatch> {
    return apiFetch<InventoryBatch>("/api/admin/inventory/batches", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  async adjustBatch(input: AdjustBatchInput): Promise<InventoryBatch> {
    return apiFetch<InventoryBatch>(
      `/api/admin/inventory/batches/${encodeURIComponent(input.batchId)}`,
      {
        method: "PATCH",
        body: JSON.stringify({
          quantityAvailable: input.quantityAvailable,
          status: input.status,
          reason: input.reason,
        }),
      }
    );
  }
}
