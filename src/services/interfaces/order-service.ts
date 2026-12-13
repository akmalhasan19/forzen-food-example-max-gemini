import type {
  DeliveryAddress,
  DeliverySlot,
  Order,
  OrderStatus,
  PaymentMethod,
  ShippingMethod,
} from "@/types/domain";

export type OrderServiceErrorCode =
  | "EMPTY_CART"
  | "INVALID_PRODUCT"
  | "INVALID_SLOT"
  | "SLOT_FULL"
  | "COLD_CHAIN_OUT_OF_RANGE"
  | "INSUFFICIENT_STOCK"
  | "ORDER_NOT_FOUND"
  | "FORBIDDEN"
  | "INVALID_STATUS_TRANSITION";

export class OrderServiceError extends Error {
  readonly code: OrderServiceErrorCode;
  readonly details?: Record<string, unknown>;

  constructor(
    code: OrderServiceErrorCode,
    message: string,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.name = "OrderServiceError";
    this.code = code;
    this.details = details;
  }
}

export interface PlaceOrderItemInput {
  productId: string;
  qty: number;
}

export interface PlaceOrderInput {
  items: PlaceOrderItemInput[];
  shippingMethod: ShippingMethod;
  paymentMethod: PaymentMethod;
  deliverySlotId: string;
  deliveryAddress: DeliveryAddress;
  promoCode?: string | null;
}

export interface PlaceOrderResult {
  order: Order;
  guestToken?: string;
}

export interface IOrderService {
  list(profileId: string): Promise<Order[]>;
  byId(orderId: string, guestToken?: string): Promise<Order | null>;
  place(input: PlaceOrderInput): Promise<PlaceOrderResult>;
  confirmSimulatedPayment(
    orderId: string,
    guestToken?: string
  ): Promise<Order>;
  cancelByCustomer(orderId: string, guestToken?: string): Promise<Order>;
  allOrders(status?: OrderStatus | "all"): Promise<Order[]>;
  updateStatus(orderId: string, status: OrderStatus): Promise<Order>;
  deliverySlots(): Promise<DeliverySlot[]>;
}
