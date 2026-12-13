import type {
  AdjustBatchInput,
  IInventoryService,
  InventoryBatchFilters,
  ReceiveBatchInput,
} from "@/services/interfaces/inventory-service";
import type { InventoryBatch } from "@/types/domain";
import { mutateMockDb, readMockDb } from "./mock-db";

export class MockInventoryRepository implements IInventoryService {
  async listBatches(
    filters?: InventoryBatchFilters
  ): Promise<InventoryBatch[]> {
    const db = readMockDb();
    const nowMs = Date.now();
    const sevenDaysMs = nowMs + 7 * 86_400_000;
    const thirtyDaysMs = nowMs + 30 * 86_400_000;

    let batches = [...db.batches];

    if (filters?.productId) {
      batches = batches.filter((b) => b.productId === filters.productId);
    }

    if (filters?.status && filters.status !== "all") {
      batches = batches.filter((b) => b.status === filters.status);
    }

    if (filters?.expiryFilter && filters.expiryFilter !== "all") {
      batches = batches.filter((b) => {
        const expiresMs = new Date(b.expiresAt).getTime();
        if (!Number.isFinite(expiresMs)) return false;

        switch (filters.expiryFilter) {
          case "expired":
            return expiresMs <= nowMs;
          case "expiring_7d":
            return expiresMs > nowMs && expiresMs <= sevenDaysMs;
          case "expiring_30d":
            return expiresMs > nowMs && expiresMs <= thirtyDaysMs;
          case "ok":
            return expiresMs > thirtyDaysMs;
          default:
            return true;
        }
      });
    }

    return batches.sort((a, b) => {
      const expDiff =
        new Date(a.expiresAt).getTime() - new Date(b.expiresAt).getTime();
      if (expDiff !== 0) return expDiff;
      return a.id.localeCompare(b.id);
    });
  }

  async receiveBatch(input: ReceiveBatchInput): Promise<InventoryBatch> {
    return mutateMockDb((db) => {
      const productExists = db.products.some((p) => p.id === input.productId);
      if (!productExists) {
        throw new Error("Produk tidak ditemukan");
      }

      const normalizedCode = input.batchCode.trim();
      if (!normalizedCode) {
        throw new Error("Kode batch wajib diisi");
      }

      const duplicate = db.batches.some(
        (b) => b.batchCode.toLowerCase() === normalizedCode.toLowerCase()
      );
      if (duplicate) {
        throw new Error(`Kode batch "${normalizedCode}" sudah terdaftar`);
      }

      if (
        !Number.isInteger(input.quantityAvailable) ||
        input.quantityAvailable <= 0
      ) {
        throw new Error("Jumlah unit harus bilangan bulat lebih dari 0");
      }

      const expiresMs = new Date(input.expiresAt).getTime();
      if (!Number.isFinite(expiresMs) || expiresMs <= Date.now()) {
        throw new Error("Tanggal kedaluwarsa harus di masa depan");
      }

      const location = input.warehouseLocation.trim();
      if (!location) {
        throw new Error("Lokasi rak gudang wajib diisi");
      }

      const nowIso = new Date().toISOString();
      const newBatch: InventoryBatch = {
        id: `batch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        productId: input.productId,
        batchCode: normalizedCode,
        quantityAvailable: input.quantityAvailable,
        status: "active",
        statusReason: null,
        receivedAt: nowIso,
        expiresAt: new Date(expiresMs).toISOString(),
        storageTempC: input.storageTempC,
        warehouseLocation: location,
        updatedAt: nowIso,
      };

      db.batches.push(newBatch);
      return newBatch;
    });
  }

  async adjustBatch(input: AdjustBatchInput): Promise<InventoryBatch> {
    return mutateMockDb((db) => {
      const batch = db.batches.find((b) => b.id === input.batchId);
      if (!batch) {
        throw new Error("Batch inventaris tidak ditemukan");
      }

      if (batch.status === "written_off") {
        throw new Error(
          "Batch yang sudah dimusnahkan (write-off) bersifat final dan tidak dapat diubah"
        );
      }

      const reason = input.reason.trim();
      if (!reason) {
        throw new Error("Alasan penyesuaian batch wajib diisi");
      }

      const nextStatus = input.status ?? batch.status;
      const nowIso = new Date().toISOString();

      if (nextStatus === "written_off") {
        batch.status = "written_off";
        batch.quantityAvailable = 0;
        batch.statusReason = reason;
        batch.updatedAt = nowIso;
        return { ...batch };
      }

      if (input.quantityAvailable !== undefined) {
        if (
          !Number.isInteger(input.quantityAvailable) ||
          input.quantityAvailable < 0
        ) {
          throw new Error("Jumlah stok tidak boleh negatif");
        }
        batch.quantityAvailable = input.quantityAvailable;
      }

      batch.status = nextStatus;
      batch.statusReason = reason;
      batch.updatedAt = nowIso;
      return { ...batch };
    });
  }
}
