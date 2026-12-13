import type { NextRequest } from "next/server";
import { handleApiError, jsonOk } from "@/lib/supabase/api-utils";
import { isSupabaseMode } from "@/lib/supabase/config";
import { MockProductRepository } from "@/services/adapters/mock/product.repository.mock";
import { queryBestSellerProducts } from "@/services/server/supabase-queries";

export async function GET(request: NextRequest) {
  try {
    const rawLimit = Number(request.nextUrl.searchParams.get("limit") ?? "8");
    const limit =
      Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 50) : 8;

    const products = isSupabaseMode()
      ? await queryBestSellerProducts(limit)
      : await new MockProductRepository().listBestSellers(limit);

    return jsonOk(products);
  } catch (err) {
    return handleApiError(err);
  }
}
