import type { NextRequest } from "next/server";
import { handleApiError, jsonError, jsonOk } from "@/lib/supabase/api-utils";
import { isSupabaseMode } from "@/lib/supabase/config";
import { MockProductRepository } from "@/services/adapters/mock/product.repository.mock";
import { queryProductBySlug } from "@/services/server/supabase-queries";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const product = isSupabaseMode()
      ? await queryProductBySlug(slug)
      : await new MockProductRepository().bySlug(slug);

    if (!product) {
      return jsonError(404, "PRODUCT_NOT_FOUND", "Produk tidak ditemukan.");
    }

    return jsonOk(product);
  } catch (err) {
    return handleApiError(err);
  }
}
