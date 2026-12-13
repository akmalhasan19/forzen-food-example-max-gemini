import type {
  DbCategory,
  DbInventoryBatch,
  DbOrder,
  DbOrderItem,
  DbOrderItemBatchAllocation,
  DbProduct,
  DbProfile,
  DbSavedAddress,
  DbSupportMessage,
} from "@/types/database";
import type {
  BatchAllocation,
  Category,
  DeliveryAddress,
  DietTag,
  InventoryBatch,
  Order,
  OrderItem,
  PaymentInstructions,
  Product,
  SavedAddress,
  SupportMessage,
  UserProfile,
} from "@/types/domain";

export function mapDbProfile(row: DbProfile): UserProfile {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    role: row.role,
    phone: row.phone,
    avatarUrl: row.avatar_url ?? undefined,
  };
}

export function mapDbCategory(row: DbCategory): Category {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    imageUrl: row.image_url,
    isActive: row.is_active,
  };
}

export function mapDbProduct(
  row: DbProduct,
  inventoryAvailable: number
): Product {
  return {
    id: row.id,
    slug: row.slug,
    categoryId: row.category_id,
    name: row.name,
    description: row.description,
    imageUrl: row.image_url,
    priceCents: row.price_cents,
    weightGrams: row.weight_grams,
    temperatureRequirement: row.temperature_requirement,
    dietTags: (row.diet_tags ?? []) as DietTag[],
    inventoryAvailable,
    flashSaleEndsAt: row.flash_sale_ends_at,
    isActive: row.is_active,
    createdAt: row.created_at,
  };
}

export function mapDbBatch(row: DbInventoryBatch): InventoryBatch {
  return {
    id: row.id,
    productId: row.product_id,
    batchCode: row.batch_code,
    quantityAvailable: row.quantity_available,
    status: row.status,
    statusReason: row.status_reason,
    receivedAt: row.received_at,
    expiresAt: row.expires_at,
    storageTempC: Number(row.storage_temp_c),
    warehouseLocation: row.warehouse_location,
    updatedAt: row.updated_at,
  };
}

export function mapDbOrder(
  orderRow: DbOrder,
  itemRows: DbOrderItem[],
  allocationRows: DbOrderItemBatchAllocation[]
): Order {
  const allocsByItem = new Map<string, BatchAllocation[]>();
  for (const alloc of allocationRows) {
    const existing = allocsByItem.get(alloc.order_item_id) ?? [];
    existing.push({
      id: alloc.id,
      orderItemId: alloc.order_item_id,
      inventoryBatchId: alloc.inventory_batch_id,
      quantity: alloc.quantity,
    });
    allocsByItem.set(alloc.order_item_id, existing);
  }

  const items: OrderItem[] = itemRows.map((item) => ({
    id: item.id,
    orderId: item.order_id,
    productId: item.product_id,
    inventoryBatchId: item.inventory_batch_id,
    productNameSnapshot: item.product_name_snapshot,
    productImageSnapshot: item.product_image_snapshot,
    productSlugSnapshot: item.product_slug_snapshot,
    quantity: item.quantity,
    unitPriceCents: item.unit_price_cents,
    lineWeightGrams: item.line_weight_grams,
    lineTotalCents: item.line_total_cents,
    batchAllocations: allocsByItem.get(item.id) ?? [],
  }));

  return {
    id: orderRow.id,
    profileId: orderRow.profile_id,
    status: orderRow.status,
    shippingMethod: orderRow.shipping_method,
    paymentMethod: orderRow.payment_method,
    paymentInstructions:
      (orderRow.payment_instructions as unknown as PaymentInstructions) ?? null,
    subtotalCents: orderRow.subtotal_cents,
    shippingCents: orderRow.shipping_cents,
    discountCents: orderRow.discount_cents,
    totalCents: orderRow.total_cents,
    distanceKm: Number(orderRow.distance_km ?? 0),
    deliverySlotStart: orderRow.delivery_slot_start,
    deliverySlotEnd: orderRow.delivery_slot_end,
    deliveryAddress: orderRow.delivery_address as unknown as DeliveryAddress,
    meltingEstimateMinutes: orderRow.melting_estimate_minutes,
    items,
    createdAt: orderRow.created_at,
    updatedAt: orderRow.updated_at,
  };
}

export function mapDbAddress(row: DbSavedAddress): SavedAddress {
  return {
    id: row.id,
    profileId: row.profile_id,
    label: row.label,
    fullName: row.full_name,
    phone: row.phone,
    street: row.street,
    city: row.city,
    state: row.state,
    zip: row.zip,
    lat: Number(row.lat),
    lng: Number(row.lng),
    isDefault: row.is_default,
    createdAt: row.created_at,
  };
}

export function mapDbSupportMessage(row: DbSupportMessage): SupportMessage {
  return {
    id: row.id,
    profileId: row.profile_id,
    name: row.name,
    email: row.email,
    subject: row.subject,
    message: row.message,
    status: row.status,
    createdAt: row.created_at,
  };
}
