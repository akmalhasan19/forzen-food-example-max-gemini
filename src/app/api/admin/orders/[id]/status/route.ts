import type { NextRequest } from "next/server";
import { z } from "zod";
import { canTransitionOrderStatus } from "@/lib/domain/order-fsm";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  handleApiError,
  jsonError,
  jsonOk,
} from "@/lib/supabase/api-utils";
import { requireAdmin } from "@/lib/supabase/auth-guard";
import { isSupabaseMode } from "@/lib/supabase/config";
import { MockOrderRepository } from "@/services/adapters/mock/order.repository.mock";
import { fetchOrderWithRelations } from "@/services/server/supabase-queries";

const UpdateOrderStatusSchema = z.object({
  status: z.enum([
    "pending",
    "paid",
    "packed",
    "shipped",
    "delivered",
    "cancelled",
  ]),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const rawBody = await request.json();
    const { status: targetStatus } = UpdateOrderStatusSchema.parse(rawBody);

    if (!isSupabaseMode()) {
      const updated = await new MockOrderRepository().updateStatus(
        id,
        targetStatus
      );
      return jsonOk(updated);
    }

    const admin = createSupabaseAdminClient();
    const { data: currentOrder, error: fetchErr } = await admin
      .from("orders")
      .select("id, status")
      .eq("id", id)
      .maybeSingle();

    if (fetchErr) {
      throw new Error(`Gagal memeriksa pesanan: ${fetchErr.message}`);
    }
    if (!currentOrder) {
      return jsonError(404, "ORDER_NOT_FOUND", "Pesanan tidak ditemukan.");
    }

    if (!canTransitionOrderStatus(currentOrder.status, targetStatus, "admin")) {
      return jsonError(
        400,
        "INVALID_STATUS_TRANSITION",
        `Transisi status tidak valid dari "${currentOrder.status}" ke "${targetStatus}".`
      );
    }

    if (targetStatus === "cancelled") {
      const { error: rpcErr } = await admin.rpc("cancel_order_and_restock", {
        p_order_id: id,
        p_is_admin: true,
        p_profile_id: null,
        p_guest_token_hash: null,
      });

      if (rpcErr) {
        throw new Error(`Gagal membatalkan pesanan: ${rpcErr.message}`);
      }
    } else {
      const { error: updErr } = await admin
        .from("orders")
        .update({ status: targetStatus })
        .eq("id", id);

      if (updErr) {
        throw new Error(`Gagal memperbarui status pesanan: ${updErr.message}`);
      }
    }

    const updatedOrder = await fetchOrderWithRelations(id);
    return jsonOk(updatedOrder);
  } catch (err) {
    return handleApiError(err);
  }
}
