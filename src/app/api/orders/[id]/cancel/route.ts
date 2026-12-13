import type { NextRequest } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  handleApiError,
  jsonError,
  jsonOk,
  sha256Hex,
} from "@/lib/supabase/api-utils";
import { getVerifiedServerUser } from "@/lib/supabase/auth-guard";
import { isSupabaseMode } from "@/lib/supabase/config";
import { MockOrderRepository } from "@/services/adapters/mock/order.repository.mock";
import { fetchOrderWithRelations } from "@/services/server/supabase-queries";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await request.json().catch(() => ({}))) as {
      guestToken?: string;
    };
    const guestToken =
      body.guestToken ?? request.nextUrl.searchParams.get("token") ?? undefined;

    if (!isSupabaseMode()) {
      const updated = await new MockOrderRepository().cancelByCustomer(
        id,
        guestToken
      );
      return jsonOk(updated);
    }

    const user = await getVerifiedServerUser();
    const admin = createSupabaseAdminClient();

    const { error: rpcError } = await admin.rpc("cancel_order_and_restock", {
      p_order_id: id,
      p_is_admin: false,
      p_profile_id: user?.id ?? null,
      p_guest_token_hash: guestToken ? sha256Hex(guestToken) : null,
    });

    if (rpcError) {
      if (rpcError.message.includes("ORDER_NOT_FOUND")) {
        return jsonError(404, "ORDER_NOT_FOUND", "Pesanan tidak ditemukan.");
      }
      if (rpcError.message.includes("FORBIDDEN")) {
        return jsonError(
          403,
          "FORBIDDEN",
          "Anda tidak memiliki akses untuk membatalkan pesanan ini."
        );
      }
      if (rpcError.message.includes("INVALID_STATUS_TRANSITION")) {
        return jsonError(
          400,
          "INVALID_STATUS_TRANSITION",
          "Pesanan hanya dapat dibatalkan saat status masih menunggu pembayaran."
        );
      }
      throw new Error(`Gagal membatalkan pesanan: ${rpcError.message}`);
    }

    const updatedOrder = await fetchOrderWithRelations(id);
    return jsonOk(updatedOrder);
  } catch (err) {
    return handleApiError(err);
  }
}
