import { handleApiError, jsonOk } from "@/lib/supabase/api-utils";
import { isSupabaseMode } from "@/lib/supabase/config";
import { MockProductRepository } from "@/services/adapters/mock/product.repository.mock";
import { querySellableInventorySnapshot } from "@/services/server/supabase-queries";

export async function GET() {
  try {
    const snapshot = isSupabaseMode()
      ? await querySellableInventorySnapshot()
      : await new MockProductRepository().inventorySnapshot();
    return jsonOk(snapshot);
  } catch (err) {
    return handleApiError(err);
  }
}
