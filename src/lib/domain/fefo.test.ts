import { describe, expect, it } from "vitest";
import { allocateFefoBatches } from "@/lib/domain/fefo";
import type { InventoryBatch } from "@/types/domain";

function makeBatch(overrides: Partial<InventoryBatch>): InventoryBatch {
  return {
    id: "b-1",
    productId: "prod-1",
    batchCode: "BATCH-001",
    quantityAvailable: 10,
    status: "active",
    statusReason: null,
    receivedAt: "2026-12-01T00:00:00.000Z",
    expiresAt: "2026-12-20T00:00:00.000Z",
    storageTempC: -18,
    warehouseLocation: "A-1-01",
    ...overrides,
  };
}

describe("allocateFefoBatches", () => {
  const now = new Date("2026-12-13T00:00:00.000Z");

  it("allocates from a single earliest-expiring active batch", () => {
    const batches: InventoryBatch[] = [
      makeBatch({
        id: "b-late",
        batchCode: "LATE",
        quantityAvailable: 20,
        expiresAt: "2027-01-10T00:00:00.000Z",
      }),
      makeBatch({
        id: "b-early",
        batchCode: "EARLY",
        quantityAvailable: 10,
        expiresAt: "2026-12-20T00:00:00.000Z",
      }),
    ];

    const result = allocateFefoBatches(batches, 6, now);
    expect(result).toEqual({
      ok: true,
      allocations: [
        {
          batchId: "b-early",
          batchCode: "EARLY",
          quantity: 6,
          expiresAt: "2026-12-20T00:00:00.000Z",
        },
      ],
    });
  });

  it("splits allocation across multiple batches in deterministic expiresAt ASC, id ASC order", () => {
    const batches: InventoryBatch[] = [
      makeBatch({
        id: "b-2",
        batchCode: "TIE-B",
        quantityAvailable: 5,
        expiresAt: "2026-12-20T00:00:00.000Z",
      }),
      makeBatch({
        id: "b-1",
        batchCode: "TIE-A",
        quantityAvailable: 4,
        expiresAt: "2026-12-20T00:00:00.000Z",
      }),
      makeBatch({
        id: "b-3",
        batchCode: "NEXT",
        quantityAvailable: 10,
        expiresAt: "2026-12-28T00:00:00.000Z",
      }),
    ];

    const result = allocateFefoBatches(batches, 11, now);
    expect(result).toEqual({
      ok: true,
      allocations: [
        {
          batchId: "b-1",
          batchCode: "TIE-A",
          quantity: 4,
          expiresAt: "2026-12-20T00:00:00.000Z",
        },
        {
          batchId: "b-2",
          batchCode: "TIE-B",
          quantity: 5,
          expiresAt: "2026-12-20T00:00:00.000Z",
        },
        {
          batchId: "b-3",
          batchCode: "NEXT",
          quantity: 2,
          expiresAt: "2026-12-28T00:00:00.000Z",
        },
      ],
    });
  });

  it("excludes expired, quarantined, written_off, and zero-quantity batches", () => {
    const batches: InventoryBatch[] = [
      makeBatch({
        id: "b-expired",
        quantityAvailable: 50,
        expiresAt: "2026-12-12T00:00:00.000Z",
      }),
      makeBatch({
        id: "b-exact-now",
        quantityAvailable: 50,
        expiresAt: "2026-12-13T00:00:00.000Z",
      }),
      makeBatch({
        id: "b-quarantined",
        quantityAvailable: 50,
        status: "quarantined",
      }),
      makeBatch({
        id: "b-written-off",
        quantityAvailable: 50,
        status: "written_off",
      }),
      makeBatch({
        id: "b-zero",
        quantityAvailable: 0,
      }),
      makeBatch({
        id: "b-valid",
        batchCode: "VALID",
        quantityAvailable: 3,
        expiresAt: "2026-12-25T00:00:00.000Z",
      }),
    ];

    const okResult = allocateFefoBatches(batches, 3, now);
    expect(okResult.ok).toBe(true);
    if (okResult.ok) {
      expect(okResult.allocations).toHaveLength(1);
      expect(okResult.allocations[0].batchId).toBe("b-valid");
    }

    const failResult = allocateFefoBatches(batches, 5, now);
    expect(failResult).toEqual({
      ok: false,
      error: "INSUFFICIENT_STOCK",
      availableQty: 3,
      shortfall: 2,
    });
  });
});
