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

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const guestToken = request.nextUrl.searchParams.get("token") ?? undefined;

    if (!isSupabaseMode()) {
      const order = await new MockOrderRepository().byId(id, guestToken);
      if (!order) {
        return jsonError(404, "ORDER_NOT_FOUND", "Pesanan tidak ditemukan.");
      }
      return jsonOk(order);
    }

    const user = await getVerifiedServerUser();
    const admin = createSupabaseAdminClient();

    const { data: orderRow, error } = await admin
      .from("orders")
      .select("id, profile_id, guest_token_hash")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw new Error(`Gagal memuat pesanan: ${error.message}`);
    }
    if (!orderRow) {
      return jsonError(404, "ORDER_NOT_FOUND", "Pesanan tidak ditemukan.");
    }

    const isAdmin = user?.role === "admin";
    const isOwner = Boolean(
      orderRow.profile_id && user && orderRow.profile_id === user.id
    );
    const isGuestOwner = Boolean(
      !orderRow.profile_id &&
        guestToken &&
        orderRow.guest_token_hash &&
        sha256Hex(guestToken) === orderRow.guest_token_hash
    );

    if (!isAdmin && !isOwner && !isGuestOwner) {
      return jsonError(
        403,
        "FORBIDDEN",
        "Anda tidak memiliki akses untuk melihat pesanan ini."
      );
    }

    const order = await fetchOrderWithRelations(id);
    if (!order) {
      return jsonError(404, "ORDER_NOT_FOUND", "Pesanan tidak ditemukan.");
    }

    return jsonOk(order);
  } catch (err) {
    return handleApiError(err);
  }
}
