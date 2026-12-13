import type { NextRequest } from "next/server";
import { z } from "zod";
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

const AdjustBatchApiSchema = z.object({
  quantityAvailable: z.number().int().min(0).optional(),
  status: z.enum(["active", "quarantined", "written_off"]).optional(),
  reason: z
    .string()
    .trim()
    .min(3, "Alasan penyesuaian batch wajib diisi (minimal 3 karakter).")
    .max(300),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const rawBody = await request.json();
    const parsed = AdjustBatchApiSchema.parse(rawBody);

    if (!isSupabaseMode()) {
      const updated = await new MockInventoryRepository().adjustBatch({
        batchId: id,
        quantityAvailable: parsed.quantityAvailable,
        status: parsed.status,
        reason: parsed.reason,
      });
      return jsonOk(updated);
    }

    const admin = createSupabaseAdminClient();
    const { data: existing, error: fetchErr } = await admin
      .from("inventory_batches")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (fetchErr) {
      throw new Error(`Gagal memeriksa batch: ${fetchErr.message}`);
    }
    if (!existing) {
      return jsonError(
        404,
        "BATCH_NOT_FOUND",
        "Batch inventaris tidak ditemukan."
      );
    }

    if (existing.status === "written_off") {
      return jsonError(
        400,
        "BATCH_FINALIZED",
        "Batch yang sudah dimusnahkan (write-off) bersifat final dan tidak dapat diubah."
      );
    }

    const nextStatus = parsed.status ?? existing.status;
    const nextQty =
      nextStatus === "written_off"
        ? 0
        : parsed.quantityAvailable !== undefined
          ? parsed.quantityAvailable
          : existing.quantity_available;

    const { data: updated, error: updateErr } = await admin
      .from("inventory_batches")
      .update({
        status: nextStatus,
        quantity_available: nextQty,
        status_reason: parsed.reason,
      })
      .eq("id", id)
      .select("*")
      .single();

    if (updateErr) {
      throw new Error(`Gagal menyesuaikan batch: ${updateErr.message}`);
    }

    return jsonOk(mapDbBatch(updated));
  } catch (err) {
    return handleApiError(err);
  }
}
