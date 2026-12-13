import type { BatchStatus, InventoryBatch } from "@/types/domain";

export interface InventoryBatchFilters {
  productId?: string;
  expiryFilter?: "all" | "expired" | "expiring_7d" | "expiring_30d" | "ok";
  status?: BatchStatus | "all";
}

export interface ReceiveBatchInput {
  productId: string;
  batchCode: string;
  quantityAvailable: number;
  expiresAt: string;
  storageTempC: number;
  warehouseLocation: string;
}

export interface AdjustBatchInput {
  batchId: string;
  quantityAvailable?: number;
  status?: BatchStatus;
  reason: string;
}

export interface IInventoryService {
  listBatches(filters?: InventoryBatchFilters): Promise<InventoryBatch[]>;
  receiveBatch(input: ReceiveBatchInput): Promise<InventoryBatch>;
  adjustBatch(input: AdjustBatchInput): Promise<InventoryBatch>;
}
