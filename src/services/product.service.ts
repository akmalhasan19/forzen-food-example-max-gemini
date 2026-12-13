import { assertSupabaseConfigIfActive, isSupabaseMode } from "@/lib/supabase/config";
import { MockProductRepository } from "@/services/adapters/mock/product.repository.mock";
import { SupabaseProductRepository } from "@/services/adapters/supabase/product.repository.supabase";
import type { IProductService } from "@/services/interfaces/product-service";

let instance: IProductService | null = null;

export function getProductService(): IProductService {
  if (!instance) {
    assertSupabaseConfigIfActive();
    instance = isSupabaseMode()
      ? new SupabaseProductRepository()
      : new MockProductRepository();
  }
  return instance;
}
