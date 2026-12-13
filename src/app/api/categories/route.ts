import { handleApiError, jsonOk } from "@/lib/supabase/api-utils";
import { isSupabaseMode } from "@/lib/supabase/config";
import { MockProductRepository } from "@/services/adapters/mock/product.repository.mock";
import { queryActiveCategories } from "@/services/server/supabase-queries";

export async function GET() {
  try {
    const categories = isSupabaseMode()
      ? await queryActiveCategories()
      : await new MockProductRepository().categories();
    return jsonOk(categories);
  } catch (err) {
    return handleApiError(err);
  }
}
