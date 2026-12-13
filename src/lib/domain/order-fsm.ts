import type { OrderStatus, UserRole } from "@/types/domain";

export const ORDER_STATUS_FLOW: readonly OrderStatus[] = [
  "pending",
  "paid",
  "packed",
  "shipped",
  "delivered",
] as const;

export const ALLOWED_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  pending: ["paid", "cancelled"],
  paid: ["packed", "cancelled"],
  packed: ["shipped", "cancelled"],
  shipped: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
};

const NEXT_PROGRESS_STATUS: Record<OrderStatus, OrderStatus | null> = {
  pending: "paid",
  paid: "packed",
  packed: "shipped",
  shipped: "delivered",
  delivered: null,
  cancelled: null,
};

/**
 * Validate whether an actor with `actorRole` may transition an order
 * from `from` to `to`.
 *
 * Customers may only cancel while the order is still `pending`.
 * Payment confirmation (`pending -> paid`) uses a dedicated payment seam.
 */
export function canTransitionOrderStatus(
  from: OrderStatus,
  to: OrderStatus,
  actorRole: UserRole
): boolean {
  if (actorRole === "customer") {
    return from === "pending" && to === "cancelled";
  }

  if (actorRole === "admin") {
    return ALLOWED_TRANSITIONS[from].includes(to);
  }

  return false;
}

/**
 * Determine whether cancelling an order from `previousStatus` should return
 * allocated stock back to sellable inventory batches.
 *
 * Shipped orders are NOT restocked for cold-chain food safety.
 */
export function shouldRestockOnCancel(previousStatus: OrderStatus): boolean {
  return (
    previousStatus === "pending" ||
    previousStatus === "paid" ||
    previousStatus === "packed"
  );
}

/**
 * Return the next forward fulfillment status for an order, or null if terminal.
 */
export function getNextOrderStatus(status: OrderStatus): OrderStatus | null {
  return NEXT_PROGRESS_STATUS[status];
}
