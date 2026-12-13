import type { InventoryBatch } from "@/types/domain";

export interface FefoAllocation {
  batchId: string;
  batchCode: string;
  quantity: number;
  expiresAt: string;
}

export type FefoAllocationResult =
  | {
      ok: true;
      allocations: FefoAllocation[];
    }
  | {
      ok: false;
      error: "INSUFFICIENT_STOCK" | "INVALID_QUANTITY";
      availableQty: number;
      shortfall: number;
    };

/**
 * Allocate stock across sellable inventory batches using FEFO
 * (First Expired, First Out) with deterministic tie-breaking by batch id.
 */
export function allocateFefoBatches(
  batches: ReadonlyArray<InventoryBatch>,
  requestedQty: number,
  now: Date = new Date()
): FefoAllocationResult {
  const nowMs = now.getTime();

  const sellable = batches
    .filter((batch) => {
      if (batch.status !== "active" || batch.quantityAvailable <= 0) {
        return false;
      }
      const expiresMs = new Date(batch.expiresAt).getTime();
      return Number.isFinite(expiresMs) && expiresMs > nowMs;
    })
    .sort((a, b) => {
      const expDiff =
        new Date(a.expiresAt).getTime() - new Date(b.expiresAt).getTime();
      if (expDiff !== 0) return expDiff;
      return a.id.localeCompare(b.id);
    });

  const availableQty = sellable.reduce(
    (sum, batch) => sum + batch.quantityAvailable,
    0
  );

  if (!Number.isInteger(requestedQty) || requestedQty <= 0) {
    return {
      ok: false,
      error: "INVALID_QUANTITY",
      availableQty,
      shortfall: 0,
    };
  }

  if (availableQty < requestedQty) {
    return {
      ok: false,
      error: "INSUFFICIENT_STOCK",
      availableQty,
      shortfall: requestedQty - availableQty,
    };
  }

  const allocations: FefoAllocation[] = [];
  let remaining = requestedQty;

  for (const batch of sellable) {
    if (remaining <= 0) break;
    const take = Math.min(remaining, batch.quantityAvailable);
    if (take > 0) {
      allocations.push({
        batchId: batch.id,
        batchCode: batch.batchCode,
        quantity: take,
        expiresAt: batch.expiresAt,
      });
      remaining -= take;
    }
  }

  return {
    ok: true,
    allocations,
  };
}
