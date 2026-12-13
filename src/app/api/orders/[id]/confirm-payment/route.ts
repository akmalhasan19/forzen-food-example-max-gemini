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
      const updated = await new MockOrderRepository().confirmSimulatedPayment(
        id,
        guestToken
      );
      return jsonOk(updated);
    }

    if (process.env.ALLOW_SIMULATED_PAYMENT !== "true") {
      return jsonError(
        403,
        "SIMULATION_DISABLED",
        "Konfirmasi pembayaran simulasi dinonaktifkan."
      );
    }

    const user = await getVerifiedServerUser();
    const admin = createSupabaseAdminClient();

    const { data: orderRow, error } = await admin
      .from("orders")
      .select("id, profile_id, guest_token_hash, status")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw new Error(`Gagal memeriksa pesanan: ${error.message}`);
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
        "Anda tidak memiliki akses untuk mengonfirmasi pembayaran pesanan ini."
      );
    }

    if (orderRow.status !== "pending") {
      return jsonError(
        400,
        "INVALID_STATUS_TRANSITION",
        "Pesanan tidak dalam status menunggu pembayaran."
      );
    }

    const { data: updatedRow, error: updateError } = await admin
      .from("orders")
      .update({ status: "paid" })
      .eq("id", id)
      .eq("status", "pending")
      .select("id")
      .maybeSingle();

    if (updateError) {
      throw new Error(`Gagal mengonfirmasi pembayaran: ${updateError.message}`);
    }
    if (!updatedRow) {
      return jsonError(
        400,
        "INVALID_STATUS_TRANSITION",
        "Status pesanan sudah berubah sebelum konfirmasi."
      );
    }

    const updatedOrder = await fetchOrderWithRelations(id);
    return jsonOk(updatedOrder);
  } catch (err) {
    return handleApiError(err);
  }
}
