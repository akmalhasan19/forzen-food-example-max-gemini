import type { NextRequest } from "next/server";
import { parseFiltersFromSearchParams } from "@/lib/domain/catalog-url";
import { handleApiError, jsonOk } from "@/lib/supabase/api-utils";
import { isSupabaseMode } from "@/lib/supabase/config";
import { MockProductRepository } from "@/services/adapters/mock/product.repository.mock";
import {
  queryActiveCategories,
  queryCatalogProducts,
  queryProductsByIds,
} from "@/services/server/supabase-queries";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;

    const idsParam = searchParams.get("ids");
    if (idsParam !== null) {
      const ids = idsParam
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean);
      const products = isSupabaseMode()
        ? await queryProductsByIds(ids)
        : await new MockProductRepository().byIds(ids);
      return jsonOk(products);
    }

    const categories = isSupabaseMode()
      ? await queryActiveCategories()
      : await new MockProductRepository().categories();

    const parsed = parseFiltersFromSearchParams(searchParams, categories);

    const directCategoryIds = searchParams
      .get("categoryIds")
      ?.split(",")
      .map((id) => id.trim())
      .filter(Boolean);
    if (directCategoryIds && directCategoryIds.length > 0) {
      parsed.categoryIds = directCategoryIds;
    }

    const minCentsRaw = searchParams.get("minPriceCents");
    if (minCentsRaw !== null && minCentsRaw !== "") {
      const minCents = Number(minCentsRaw);
      if (Number.isFinite(minCents)) {
        parsed.minPriceCents = minCents;
      }
    }

    const maxCentsRaw = searchParams.get("maxPriceCents");
    if (maxCentsRaw !== null && maxCentsRaw !== "") {
      const maxCents = Number(maxCentsRaw);
      if (Number.isFinite(maxCents)) {
        parsed.maxPriceCents = maxCents;
      }
    }

    const products = isSupabaseMode()
      ? await queryCatalogProducts(parsed)
      : await new MockProductRepository().list(parsed);

    return jsonOk(products);
  } catch (err) {
    return handleApiError(err);
  }
}
