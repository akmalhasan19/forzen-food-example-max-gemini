import { assertSupabaseConfigIfActive, isSupabaseMode } from "@/lib/supabase/config";
import { MockOrderRepository } from "@/services/adapters/mock/order.repository.mock";
import { SupabaseOrderRepository } from "@/services/adapters/supabase/order.repository.supabase";
import type { IOrderService } from "@/services/interfaces/order-service";

let instance: IOrderService | null = null;

export function getOrderService(): IOrderService {
  if (!instance) {
    assertSupabaseConfigIfActive();
    instance = isSupabaseMode()
      ? new SupabaseOrderRepository()
      : new MockOrderRepository();
  }
  return instance;
}
