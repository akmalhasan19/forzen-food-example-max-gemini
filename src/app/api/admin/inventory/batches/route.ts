import type { NextRequest } from "next/server";
import { ReceiveBatchSchema } from "@/lib/schemas/inventory";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  handleApiError,
  jsonError,
  jsonOk,
} from "@/lib/supabase/api-utils";
import { requireAdmin } from "@/lib/supabase/auth-guard";
import { isSupabaseMode } from "@/lib/supabase/config";
import { mapDbBatch } from "@/lib/supabase/mappers";
import { MockInventoryRepository } from "@/services/adapters/mock/inventory.repository.mock";
import type { InventoryBatchFilters } from "@/services/interfaces/inventory-service";
import type { BatchStatus } from "@/types/domain";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const { searchParams } = request.nextUrl;

    const filters: InventoryBatchFilters = {
      productId: searchParams.get("productId") ?? undefined,
      expiryFilter:
        (searchParams.get("expiryFilter") as InventoryBatchFilters["expiryFilter"]) ??
        "all",
      status:
        (searchParams.get("status") as BatchStatus | "all" | null) ?? "all",
    };

    if (!isSupabaseMode()) {
      const batches = await new MockInventoryRepository().listBatches(filters);
      return jsonOk(batches);
    }

    const admin = createSupabaseAdminClient();
    let query = admin
      .from("inventory_batches")
      .select("*")
      .order("expires_at", { ascending: true })
      .order("id", { ascending: true });

    if (filters.productId) {
      query = query.eq("product_id", filters.productId);
    }
    if (filters.status && filters.status !== "all") {
      query = query.eq("status", filters.status);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(`Gagal memuat batch inventaris: ${error.message}`);
    }

    let batches = (data ?? []).map(mapDbBatch);
    if (filters.expiryFilter && filters.expiryFilter !== "all") {
      const nowMs = Date.now();
      const sevenDaysMs = nowMs + 7 * 86_400_000;
      const thirtyDaysMs = nowMs + 30 * 86_400_000;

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

    return jsonOk(batches);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    const rawBody = await request.json();
    const parsed = ReceiveBatchSchema.parse(rawBody);

    if (!isSupabaseMode()) {
      const created = await new MockInventoryRepository().receiveBatch(parsed);
      return jsonOk(created, 201);
    }

    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("inventory_batches")
      .insert({
        product_id: parsed.productId,
        batch_code: parsed.batchCode,
        quantity_available: parsed.quantityAvailable,
        status: "active",
        status_reason: null,
        expires_at: new Date(parsed.expiresAt).toISOString(),
        storage_temp_c: parsed.storageTempC,
        warehouse_location: parsed.warehouseLocation,
      })
      .select("*")
      .single();

    if (error) {
      if (error.code === "23505") {
        return jsonError(
          409,
          "DUPLICATE_BATCH_CODE",
          `Kode batch "${parsed.batchCode}" sudah terdaftar.`
        );
      }
      throw new Error(`Gagal menerima batch baru: ${error.message}`);
    }

    return jsonOk(mapDbBatch(data), 201);
  } catch (err) {
    return handleApiError(err);
  }
}
