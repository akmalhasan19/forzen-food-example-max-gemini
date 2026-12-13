import { SELLER_LOCATION } from "@/lib/constants/seller";
import { evaluateColdChain } from "@/lib/domain/cold-chain";
import { allocateFefoBatches, type FefoAllocation } from "@/lib/domain/fefo";
import {
  canTransitionOrderStatus,
  shouldRestockOnCancel,
} from "@/lib/domain/order-fsm";
import { buildPaymentInstructions } from "@/lib/domain/payment-instructions";
import { evaluatePromoCode } from "@/lib/domain/promo";
import { generateDeliverySlots } from "@/lib/utils/datetime";
import { haversineDistanceKm } from "@/lib/utils/distance";
import {
  OrderServiceError,
  type IOrderService,
  type PlaceOrderInput,
  type PlaceOrderResult,
} from "@/services/interfaces/order-service";
import { useAuthStore } from "@/store/auth-store";
import type {
  BatchAllocation,
  DeliverySlot,
  Order,
  OrderItem,
  OrderStatus,
} from "@/types/domain";
import { mutateMockDb, readMockDb, type MockDatabase } from "./mock-db";

async function hashGuestToken(token: string): Promise<string> {
  if (
    typeof globalThis.crypto !== "undefined" &&
    globalThis.crypto.subtle &&
    typeof TextEncoder !== "undefined"
  ) {
    const data = new TextEncoder().encode(token);
    const digest = await globalThis.crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  // Deterministic fallback in restricted non-WebCrypto runtimes
  let h1 = 0x811c9dc5;
  for (let i = 0; i < token.length; i++) {
    h1 ^= token.charCodeAt(i);
    h1 = Math.imul(h1, 0x01000193);
  }
  return `fnv-${(h1 >>> 0).toString(16)}`;
}

function generateRandomGuestToken(): string {
  if (
    typeof globalThis.crypto !== "undefined" &&
    typeof globalThis.crypto.randomUUID === "function"
  ) {
    return `gt_${globalThis.crypto.randomUUID().replace(/-/g, "")}`;
  }
  return `gt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

function restockOrderAllocations(
  db: MockDatabase,
  order: Order,
  nowIso: string
): void {
  const allocationsToRestore: Array<{
    inventoryBatchId: string;
    quantity: number;
  }> = [];

  for (const item of order.items) {
    if (item.batchAllocations && item.batchAllocations.length > 0) {
      for (const alloc of item.batchAllocations) {
        allocationsToRestore.push({
          inventoryBatchId: alloc.inventoryBatchId,
          quantity: alloc.quantity,
        });
      }
    } else {
      const fromDb = db.allocations.filter((a) => a.orderItemId === item.id);
      if (fromDb.length > 0) {
        for (const alloc of fromDb) {
          allocationsToRestore.push({
            inventoryBatchId: alloc.inventoryBatchId,
            quantity: alloc.quantity,
          });
        }
      } else if (item.inventoryBatchId) {
        allocationsToRestore.push({
          inventoryBatchId: item.inventoryBatchId,
          quantity: item.quantity,
        });
      }
    }
  }

  for (const alloc of allocationsToRestore) {
    const batch = db.batches.find((b) => b.id === alloc.inventoryBatchId);
    if (batch && batch.status !== "written_off") {
      batch.quantityAvailable += alloc.quantity;
      batch.updatedAt = nowIso;
    }
  }
}

async function authorizeOrderAccess(
  order: Order,
  guestToken?: string
): Promise<boolean> {
  const authUser = useAuthStore.getState().user;
  if (authUser?.role === "admin") {
    return true;
  }

  if (order.profileId) {
    if (authUser && authUser.id === order.profileId) {
      return true;
    }
    return false;
  }

  // Guest order requires valid guestToken
  if (!guestToken || !order.guestTokenHash) {
    return false;
  }
  const providedHash = await hashGuestToken(guestToken);
  return providedHash === order.guestTokenHash;
}

export class MockOrderRepository implements IOrderService {
  async list(profileId: string): Promise<Order[]> {
    const db = readMockDb();
    return db.orders
      .filter((o) => o.profileId === profileId)
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }

  async byId(orderId: string, guestToken?: string): Promise<Order | null> {
    const db = readMockDb();
    const order = db.orders.find((o) => o.id === orderId);
    if (!order) return null;

    const allowed = await authorizeOrderAccess(order, guestToken);
    if (!allowed) return null;

    return order;
  }

  async place(input: PlaceOrderInput): Promise<PlaceOrderResult> {
    if (!input.items || input.items.length === 0) {
      throw new OrderServiceError("EMPTY_CART", "Keranjang belanja kosong.");
    }

    // Merge duplicate productIds deterministically
    const mergedQtyByProduct = new Map<string, number>();
    for (const item of input.items) {
      if (!Number.isInteger(item.qty) || item.qty <= 0) {
        throw new OrderServiceError(
          "INVALID_PRODUCT",
          "Jumlah produk pesanan tidak valid."
        );
      }
      mergedQtyByProduct.set(
        item.productId,
        (mergedQtyByProduct.get(item.productId) ?? 0) + item.qty
      );
    }

    const authState = useAuthStore.getState();
    const currentUser =
      authState.isAuthenticated && authState.user ? authState.user : null;

    const guestToken = currentUser ? undefined : generateRandomGuestToken();
    const guestTokenHash = guestToken
      ? await hashGuestToken(guestToken)
      : null;

    const now = new Date();
    const nowIso = now.toISOString();

    const createdOrder = mutateMockDb((db) => {
      // 1. Validate delivery slot capacity deterministically
      const slots = generateDeliverySlots(7, db.orders);
      const selectedSlot = slots.find((s) => s.id === input.deliverySlotId);
      if (!selectedSlot) {
        throw new OrderServiceError(
          "INVALID_SLOT",
          "Slot pengiriman tidak valid atau sudah kedaluwarsa."
        );
      }
      if (selectedSlot.booked >= selectedSlot.capacity) {
        throw new OrderServiceError(
          "SLOT_FULL",
          "Slot pengiriman yang dipilih sudah penuh. Silakan pilih jadwal lain."
        );
      }

      // 2. Resolve products from DB and compute authoritative totals & cold-chain
      const resolvedItems: Array<{
        productId: string;
        qty: number;
        name: string;
        imageUrl: string;
        slug: string;
        priceCents: number;
        weightGrams: number;
        temperatureRequirement: "frozen" | "chilled" | "ambient";
      }> = [];

      for (const [productId, qty] of mergedQtyByProduct.entries()) {
        const product = db.products.find(
          (p) => p.id === productId && p.isActive
        );
        if (!product) {
          throw new OrderServiceError(
            "INVALID_PRODUCT",
            `Produk ${productId} tidak tersedia atau sudah dinonaktifkan.`
          );
        }
        resolvedItems.push({
          productId: product.id,
          qty,
          name: product.name,
          imageUrl: product.imageUrl,
          slug: product.slug,
          priceCents: product.priceCents,
          weightGrams: product.weightGrams,
          temperatureRequirement: product.temperatureRequirement,
        });
      }

      const distanceKm =
        input.deliveryAddress.lat != null && input.deliveryAddress.lng != null
          ? haversineDistanceKm(
              SELLER_LOCATION.lat,
              SELLER_LOCATION.lng,
              input.deliveryAddress.lat,
              input.deliveryAddress.lng
            )
          : 0;

      const coldChain = evaluateColdChain({
        items: resolvedItems.map((i) => ({
          unitWeightGrams: i.weightGrams,
          qty: i.qty,
          temperatureRequirement: i.temperatureRequirement,
        })),
        method: input.shippingMethod,
        distanceKm,
      });

      if (!coldChain.isAllowed) {
        throw new OrderServiceError(
          "COLD_CHAIN_OUT_OF_RANGE",
          coldChain.blockReason ??
            "Alamat pengiriman di luar batas aman rantai dingin."
        );
      }

      // 3. Allocate FEFO batches atomically (validate all items before mutating)
      const plannedAllocations = new Map<string, FefoAllocation[]>();
      for (const item of resolvedItems) {
        const productBatches = db.batches.filter(
          (b) => b.productId === item.productId
        );
        const fefoResult = allocateFefoBatches(productBatches, item.qty, now);
        if (!fefoResult.ok) {
          throw new OrderServiceError(
            "INSUFFICIENT_STOCK",
            `Stok ${item.name} tidak mencukupi (tersedia ${fefoResult.availableQty}, diminta ${item.qty}).`,
            {
              productId: item.productId,
              productName: item.name,
              availableQty: fefoResult.availableQty,
              requestedQty: item.qty,
            }
          );
        }
        plannedAllocations.set(item.productId, fefoResult.allocations);
      }

      // 4. Commit batch stock deductions and persist order + allocations
      const orderId = `ord-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const orderItems: OrderItem[] = [];

      let subtotalCents = 0;

      resolvedItems.forEach((item, idx) => {
        const allocations = plannedAllocations.get(item.productId) ?? [];
        const orderItemId = `oi-${orderId}-${idx}`;
        const batchAllocations: BatchAllocation[] = [];

        for (let aIdx = 0; aIdx < allocations.length; aIdx++) {
          const alloc = allocations[aIdx];
          const batch = db.batches.find((b) => b.id === alloc.batchId);
          if (batch) {
            batch.quantityAvailable -= alloc.quantity;
            batch.updatedAt = nowIso;
          }
          const allocationRecord: BatchAllocation = {
            id: `alloc-${orderItemId}-${aIdx}`,
            orderItemId,
            inventoryBatchId: alloc.batchId,
            quantity: alloc.quantity,
          };
          batchAllocations.push(allocationRecord);
          db.allocations.push(allocationRecord);
        }

        const lineTotalCents = item.priceCents * item.qty;
        subtotalCents += lineTotalCents;

        orderItems.push({
          id: orderItemId,
          orderId,
          productId: item.productId,
          inventoryBatchId: allocations[0]?.batchId ?? null,
          productNameSnapshot: item.name,
          productImageSnapshot: item.imageUrl,
          productSlugSnapshot: item.slug,
          quantity: item.qty,
          unitPriceCents: item.priceCents,
          lineWeightGrams: item.weightGrams * item.qty,
          lineTotalCents,
          batchAllocations,
        });
      });

      const promoEval = evaluatePromoCode(input.promoCode, subtotalCents);
      const discountCents = promoEval.valid ? promoEval.discountCents : 0;

      const order: Order = {
        id: orderId,
        profileId: currentUser?.id ?? null,
        guestTokenHash,
        status: "pending",
        shippingMethod: input.shippingMethod,
        paymentMethod: input.paymentMethod,
        paymentInstructions: buildPaymentInstructions(
          orderId,
          input.paymentMethod,
          input.deliveryAddress.phone,
          now
        ),
        subtotalCents,
        shippingCents: coldChain.shippingCents,
        discountCents,
        totalCents: Math.max(0, subtotalCents - discountCents) + coldChain.shippingCents,
        distanceKm: Number(distanceKm.toFixed(2)),
        deliverySlotStart: selectedSlot.startTime,
        deliverySlotEnd: selectedSlot.endTime,
        deliveryAddress: { ...input.deliveryAddress },
        meltingEstimateMinutes: coldChain.safetyMarginMinutes,
        items: orderItems,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      db.orders.push(order);
      return order;
    });

    return {
      order: createdOrder,
      ...(guestToken ? { guestToken } : {}),
    };
  }

  async confirmSimulatedPayment(
    orderId: string,
    guestToken?: string
  ): Promise<Order> {
    const snapshotOrder = readMockDb().orders.find((o) => o.id === orderId);
    if (!snapshotOrder) {
      throw new OrderServiceError("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.");
    }

    const allowed = await authorizeOrderAccess(snapshotOrder, guestToken);
    if (!allowed) {
      throw new OrderServiceError(
        "FORBIDDEN",
        "Anda tidak memiliki akses untuk mengonfirmasi pembayaran pesanan ini."
      );
    }

    return mutateMockDb((db) => {
      const order = db.orders.find((o) => o.id === orderId);
      if (!order) {
        throw new OrderServiceError(
          "ORDER_NOT_FOUND",
          "Pesanan tidak ditemukan."
        );
      }

      if (order.status !== "pending") {
        throw new OrderServiceError(
          "INVALID_STATUS_TRANSITION",
          "Pesanan tidak dalam status menunggu pembayaran."
        );
      }

      order.status = "paid";
      order.updatedAt = new Date().toISOString();
      return { ...order };
    });
  }

  async cancelByCustomer(
    orderId: string,
    guestToken?: string
  ): Promise<Order> {
    const snapshotOrder = readMockDb().orders.find((o) => o.id === orderId);
    if (!snapshotOrder) {
      throw new OrderServiceError("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.");
    }

    const allowed = await authorizeOrderAccess(snapshotOrder, guestToken);
    if (!allowed) {
      throw new OrderServiceError(
        "FORBIDDEN",
        "Anda tidak memiliki akses untuk membatalkan pesanan ini."
      );
    }

    return mutateMockDb((db) => {
      const order = db.orders.find((o) => o.id === orderId);
      if (!order) {
        throw new OrderServiceError(
          "ORDER_NOT_FOUND",
          "Pesanan tidak ditemukan."
        );
      }

      if (!canTransitionOrderStatus(order.status, "cancelled", "customer")) {
        throw new OrderServiceError(
          "INVALID_STATUS_TRANSITION",
          "Pesanan hanya dapat dibatalkan saat status masih menunggu pembayaran."
        );
      }

      const previousStatus = order.status;
      const nowIso = new Date().toISOString();
      order.status = "cancelled";
      order.updatedAt = nowIso;

      if (shouldRestockOnCancel(previousStatus)) {
        restockOrderAllocations(db, order, nowIso);
      }

      return { ...order };
    });
  }

  async allOrders(status?: OrderStatus | "all"): Promise<Order[]> {
    const db = readMockDb();
    let orders = [...db.orders];
    if (status && status !== "all") {
      orders = orders.filter((o) => o.status === status);
    }
    return orders.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async updateStatus(orderId: string, status: OrderStatus): Promise<Order> {
    return mutateMockDb((db) => {
      const order = db.orders.find((o) => o.id === orderId);
      if (!order) {
        throw new OrderServiceError(
          "ORDER_NOT_FOUND",
          `Pesanan ${orderId} tidak ditemukan.`
        );
      }

      if (!canTransitionOrderStatus(order.status, status, "admin")) {
        throw new OrderServiceError(
          "INVALID_STATUS_TRANSITION",
          `Transisi status tidak valid dari "${order.status}" ke "${status}".`
        );
      }

      const previousStatus = order.status;
      const nowIso = new Date().toISOString();
      order.status = status;
      order.updatedAt = nowIso;

      if (status === "cancelled" && shouldRestockOnCancel(previousStatus)) {
        restockOrderAllocations(db, order, nowIso);
      }

      return { ...order };
    });
  }

  async deliverySlots(): Promise<DeliverySlot[]> {
    const db = readMockDb();
    return generateDeliverySlots(7, db.orders);
  }
}
