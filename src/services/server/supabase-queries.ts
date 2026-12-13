import "server-only";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  mapDbCategory,
  mapDbOrder,
  mapDbProduct,
} from "@/lib/supabase/mappers";
import { generateDeliverySlots } from "@/lib/utils/datetime";
import type {
  CatalogFilters,
  Category,
  DeliverySlot,
  Order,
  OrderStatus,
  Product,
} from "@/types/domain";

export async function querySellableInventorySnapshot(): Promise<
  Record<string, number>
> {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("product_sellable_inventory")
    .select("product_id, inventory_available");

  if (error) {
    throw new Error(`Gagal memuat stok inventaris: ${error.message}`);
  }

  const snapshot: Record<string, number> = {};
  for (const row of data ?? []) {
    snapshot[row.product_id] = row.inventory_available ?? 0;
  }
  return snapshot;
}

export async function queryActiveCategories(): Promise<Category[]> {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("categories")
    .select("*")
    .eq("is_active", true)
    .order("name", { ascending: true });

  if (error) {
    throw new Error(`Gagal memuat kategori: ${error.message}`);
  }

  return (data ?? []).map(mapDbCategory);
}

export async function queryCatalogProducts(
  filters: CatalogFilters
): Promise<Product[]> {
  const admin = createSupabaseAdminClient();
  const [productsRes, categories, snapshot] = await Promise.all([
    admin.from("products").select("*").eq("is_active", true),
    queryActiveCategories(),
    querySellableInventorySnapshot(),
  ]);

  if (productsRes.error) {
    throw new Error(`Gagal memuat produk: ${productsRes.error.message}`);
  }

  const categoryNameById = new Map(
    categories.map((c) => [c.id, c.name.toLowerCase()])
  );

  let result = (productsRes.data ?? []).map((row) =>
    mapDbProduct(row, snapshot[row.id] ?? 0)
  );

  const query = filters.query?.trim().toLowerCase();
  if (query) {
    result = result.filter((p) => {
      const catName = categoryNameById.get(p.categoryId) ?? "";
      return (
        p.name.toLowerCase().includes(query) ||
        p.description.toLowerCase().includes(query) ||
        catName.includes(query)
      );
    });
  }

  if (filters.categoryIds.length > 0) {
    result = result.filter((p) => filters.categoryIds.includes(p.categoryId));
  }

  if (filters.minPriceCents !== undefined) {
    result = result.filter((p) => p.priceCents >= filters.minPriceCents!);
  }
  if (filters.maxPriceCents !== undefined) {
    result = result.filter((p) => p.priceCents <= filters.maxPriceCents!);
  }

  if (filters.temperature && filters.temperature.length > 0) {
    result = result.filter((p) =>
      filters.temperature!.includes(p.temperatureRequirement)
    );
  }

  if (filters.dietTags && filters.dietTags.length > 0) {
    result = result.filter((p) =>
      filters.dietTags!.some((tag) => p.dietTags.includes(tag))
    );
  }

  if (filters.inStockOnly) {
    result = result.filter((p) => p.inventoryAvailable > 0);
  }

  switch (filters.sortBy) {
    case "price_asc":
      result.sort((a, b) => a.priceCents - b.priceCents);
      break;
    case "price_desc":
      result.sort((a, b) => b.priceCents - a.priceCents);
      break;
    case "newest":
      result.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      break;
    case "featured":
    default:
      result.sort((a, b) => {
        if (a.flashSaleEndsAt && !b.flashSaleEndsAt) return -1;
        if (!a.flashSaleEndsAt && b.flashSaleEndsAt) return 1;
        return b.inventoryAvailable - a.inventoryAvailable;
      });
      break;
  }

  return result;
}

export async function queryBestSellerProducts(
  limit: number = 8
): Promise<Product[]> {
  const admin = createSupabaseAdminClient();
  const [productsRes, snapshot, nonCancelledOrdersRes] = await Promise.all([
    admin.from("products").select("*").eq("is_active", true),
    querySellableInventorySnapshot(),
    admin.from("orders").select("id").neq("status", "cancelled"),
  ]);

  if (productsRes.error) {
    throw new Error(`Gagal memuat produk: ${productsRes.error.message}`);
  }

  const orderIds = (nonCancelledOrdersRes.data ?? []).map((o) => o.id);
  const soldByProduct: Record<string, number> = {};

  if (orderIds.length > 0) {
    const { data: items } = await admin
      .from("order_items")
      .select("product_id, quantity")
      .in("order_id", orderIds);

    for (const item of items ?? []) {
      soldByProduct[item.product_id] =
        (soldByProduct[item.product_id] ?? 0) + item.quantity;
    }
  }

  return (productsRes.data ?? [])
    .map((row) => mapDbProduct(row, snapshot[row.id] ?? 0))
    .sort((a, b) => {
      const soldDiff = (soldByProduct[b.id] ?? 0) - (soldByProduct[a.id] ?? 0);
      if (soldDiff !== 0) return soldDiff;
      if (a.flashSaleEndsAt && !b.flashSaleEndsAt) return -1;
      if (!a.flashSaleEndsAt && b.flashSaleEndsAt) return 1;
      return b.inventoryAvailable - a.inventoryAvailable;
    })
    .slice(0, limit);
}

export async function querySearchProducts(
  query: string,
  limit: number = 6
): Promise<Product[]> {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return [];

  const admin = createSupabaseAdminClient();
  const [productsRes, categories, snapshot] = await Promise.all([
    admin.from("products").select("*").eq("is_active", true),
    queryActiveCategories(),
    querySellableInventorySnapshot(),
  ]);

  if (productsRes.error) {
    throw new Error(`Gagal mencari produk: ${productsRes.error.message}`);
  }

  const categoryNameById = new Map(
    categories.map((c) => [c.id, c.name.toLowerCase()])
  );

  return (productsRes.data ?? [])
    .map((row) => mapDbProduct(row, snapshot[row.id] ?? 0))
    .filter((p) => {
      const catName = categoryNameById.get(p.categoryId) ?? "";
      return (
        p.name.toLowerCase().includes(trimmed) ||
        p.description.toLowerCase().includes(trimmed) ||
        catName.includes(trimmed)
      );
    })
    .slice(0, limit);
}

export async function queryProductBySlug(
  slug: string
): Promise<Product | null> {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("products")
    .select("*")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();

  if (error) {
    throw new Error(`Gagal memuat produk: ${error.message}`);
  }
  if (!data) return null;

  const snapshot = await querySellableInventorySnapshot();
  return mapDbProduct(data, snapshot[data.id] ?? 0);
}

export async function queryProductsByIds(ids: string[]): Promise<Product[]> {
  if (ids.length === 0) return [];
  const admin = createSupabaseAdminClient();
  const [productsRes, snapshot] = await Promise.all([
    admin.from("products").select("*").in("id", ids).eq("is_active", true),
    querySellableInventorySnapshot(),
  ]);

  if (productsRes.error) {
    throw new Error(`Gagal memuat produk: ${productsRes.error.message}`);
  }

  const byId = new Map(
    (productsRes.data ?? []).map((row) => [
      row.id,
      mapDbProduct(row, snapshot[row.id] ?? 0),
    ])
  );

  return ids
    .map((id) => byId.get(id))
    .filter((p): p is Product => Boolean(p));
}

export async function queryDeliverySlots(): Promise<DeliverySlot[]> {
  const admin = createSupabaseAdminClient();
  const nowIso = new Date().toISOString();
  const { data, error } = await admin
    .from("orders")
    .select("status, delivery_slot_start")
    .neq("status", "cancelled")
    .gte("delivery_slot_start", nowIso);

  if (error) {
    throw new Error(`Gagal memuat jadwal pengiriman: ${error.message}`);
  }

  const mapped = (data ?? []).map((row) => ({
    status: row.status,
    deliverySlotStart: row.delivery_slot_start,
  }));

  return generateDeliverySlots(7, mapped);
}

export async function fetchOrderWithRelations(
  orderId: string
): Promise<Order | null> {
  const admin = createSupabaseAdminClient();
  const { data: orderRow, error: orderError } = await admin
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .maybeSingle();

  if (orderError) {
    throw new Error(`Gagal memuat pesanan: ${orderError.message}`);
  }
  if (!orderRow) return null;

  const { data: itemRows, error: itemsError } = await admin
    .from("order_items")
    .select("*")
    .eq("order_id", orderId);

  if (itemsError) {
    throw new Error(`Gagal memuat item pesanan: ${itemsError.message}`);
  }

  const itemIds = (itemRows ?? []).map((i) => i.id);
  let allocationRows: Awaited<
    ReturnType<typeof fetchAllocationsForItemIds>
  > = [];
  if (itemIds.length > 0) {
    allocationRows = await fetchAllocationsForItemIds(itemIds);
  }

  return mapDbOrder(orderRow, itemRows ?? [], allocationRows);
}

async function fetchAllocationsForItemIds(itemIds: string[]) {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("order_item_batch_allocations")
    .select("*")
    .in("order_item_id", itemIds);

  if (error) {
    throw new Error(`Gagal memuat alokasi batch: ${error.message}`);
  }
  return data ?? [];
}

export async function fetchOrdersWithRelations(options: {
  profileId?: string;
  status?: OrderStatus | "all";
}): Promise<Order[]> {
  const admin = createSupabaseAdminClient();
  let query = admin
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false });

  if (options.profileId) {
    query = query.eq("profile_id", options.profileId);
  }
  if (options.status && options.status !== "all") {
    query = query.eq("status", options.status);
  }

  const { data: orderRows, error: ordersError } = await query;
  if (ordersError) {
    throw new Error(`Gagal memuat daftar pesanan: ${ordersError.message}`);
  }
  if (!orderRows || orderRows.length === 0) return [];

  const orderIds = orderRows.map((o) => o.id);
  const { data: itemRows, error: itemsError } = await admin
    .from("order_items")
    .select("*")
    .in("order_id", orderIds);

  if (itemsError) {
    throw new Error(`Gagal memuat item pesanan: ${itemsError.message}`);
  }

  const itemIds = (itemRows ?? []).map((i) => i.id);
  const allocationRows =
    itemIds.length > 0 ? await fetchAllocationsForItemIds(itemIds) : [];

  const itemsByOrderId = new Map<string, typeof itemRows>();
  for (const item of itemRows ?? []) {
    const existing = itemsByOrderId.get(item.order_id) ?? [];
    existing.push(item);
    itemsByOrderId.set(item.order_id, existing);
  }

  return orderRows.map((orderRow) =>
    mapDbOrder(
      orderRow,
      itemsByOrderId.get(orderRow.id) ?? [],
      allocationRows
    )
  );
}
