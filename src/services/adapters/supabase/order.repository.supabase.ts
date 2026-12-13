import type {
  IOrderService,
  PlaceOrderInput,
  PlaceOrderResult,
} from "@/services/interfaces/order-service";
import type { DeliverySlot, Order, OrderStatus } from "@/types/domain";
import { ApiHttpError, apiFetch } from "./http-client";

export class SupabaseOrderRepository implements IOrderService {
  async list(): Promise<Order[]> {
    return apiFetch<Order[]>("/api/orders");
  }

  async byId(orderId: string, guestToken?: string): Promise<Order | null> {
    const qs = guestToken
      ? `?token=${encodeURIComponent(guestToken)}`
      : "";
    try {
      return await apiFetch<Order>(
        `/api/orders/${encodeURIComponent(orderId)}${qs}`
      );
    } catch (err) {
      if (
        err instanceof ApiHttpError &&
        (err.status === 403 || err.status === 404)
      ) {
        return null;
      }
      throw err;
    }
  }

  async place(input: PlaceOrderInput): Promise<PlaceOrderResult> {
    return apiFetch<PlaceOrderResult>("/api/orders", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  async confirmSimulatedPayment(
    orderId: string,
    guestToken?: string
  ): Promise<Order> {
    return apiFetch<Order>(
      `/api/orders/${encodeURIComponent(orderId)}/confirm-payment`,
      {
        method: "POST",
        body: JSON.stringify(guestToken ? { guestToken } : {}),
      }
    );
  }

  async cancelByCustomer(
    orderId: string,
    guestToken?: string
  ): Promise<Order> {
    return apiFetch<Order>(
      `/api/orders/${encodeURIComponent(orderId)}/cancel`,
      {
        method: "POST",
        body: JSON.stringify(guestToken ? { guestToken } : {}),
      }
    );
  }

  async allOrders(status?: OrderStatus | "all"): Promise<Order[]> {
    const qs =
      status && status !== "all" ? `?status=${encodeURIComponent(status)}` : "";
    return apiFetch<Order[]>(`/api/admin/orders${qs}`);
  }

  async updateStatus(orderId: string, status: OrderStatus): Promise<Order> {
    return apiFetch<Order>(
      `/api/admin/orders/${encodeURIComponent(orderId)}/status`,
      {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }
    );
  }

  async deliverySlots(): Promise<DeliverySlot[]> {
    return apiFetch<DeliverySlot[]>("/api/delivery-slots");
  }
}
