import type { NextRequest } from "next/server";
import { handleApiError, jsonOk } from "@/lib/supabase/api-utils";
import { isSupabaseMode } from "@/lib/supabase/config";
import { MockProductRepository } from "@/services/adapters/mock/product.repository.mock";
import { querySearchProducts } from "@/services/server/supabase-queries";

export async function GET(request: NextRequest) {
  try {
    const query = request.nextUrl.searchParams.get("q") ?? "";
    const rawLimit = Number(request.nextUrl.searchParams.get("limit") ?? "6");
    const limit =
      Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 30) : 6;

    const products = isSupabaseMode()
      ? await querySearchProducts(query, limit)
      : await new MockProductRepository().search(query, limit);

    return jsonOk(products);
  } catch (err) {
    return handleApiError(err);
  }
}
