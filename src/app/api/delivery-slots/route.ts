import { handleApiError, jsonOk } from "@/lib/supabase/api-utils";
import { isSupabaseMode } from "@/lib/supabase/config";
import { MockOrderRepository } from "@/services/adapters/mock/order.repository.mock";
import { queryDeliverySlots } from "@/services/server/supabase-queries";

export async function GET() {
  try {
    const slots = isSupabaseMode()
      ? await queryDeliverySlots()
      : await new MockOrderRepository().deliverySlots();
    return jsonOk(slots);
  } catch (err) {
    return handleApiError(err);
  }
}
