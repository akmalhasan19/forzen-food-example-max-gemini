import type { NextRequest } from "next/server";
import { handleApiError, jsonOk } from "@/lib/supabase/api-utils";
import { requireAdmin } from "@/lib/supabase/auth-guard";
import { isSupabaseMode } from "@/lib/supabase/config";
import { MockOrderRepository } from "@/services/adapters/mock/order.repository.mock";
import { fetchOrdersWithRelations } from "@/services/server/supabase-queries";
import type { OrderStatus } from "@/types/domain";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const statusParam =
      (request.nextUrl.searchParams.get("status") as OrderStatus | "all" | null) ??
      "all";

    const orders = isSupabaseMode()
      ? await fetchOrdersWithRelations({ status: statusParam })
      : await new MockOrderRepository().allOrders(statusParam);

    return jsonOk(orders);
  } catch (err) {
    return handleApiError(err);
  }
}
