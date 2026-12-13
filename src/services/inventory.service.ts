import { assertSupabaseConfigIfActive, isSupabaseMode } from "@/lib/supabase/config";
import { MockInventoryRepository } from "@/services/adapters/mock/inventory.repository.mock";
import { SupabaseInventoryRepository } from "@/services/adapters/supabase/inventory.repository.supabase";
import type { IInventoryService } from "@/services/interfaces/inventory-service";

let instance: IInventoryService | null = null;

export function getInventoryService(): IInventoryService {
  if (!instance) {
    assertSupabaseConfigIfActive();
    instance = isSupabaseMode()
      ? new SupabaseInventoryRepository()
      : new MockInventoryRepository();
  }
  return instance;
}
