import type { NextRequest } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { handleApiError, jsonError, jsonOk } from "@/lib/supabase/api-utils";
import { isSupabaseMode } from "@/lib/supabase/config";
import { readMockDb } from "@/services/adapters/mock/mock-db";
import type { OrderStatus, ShippingMethod } from "@/types/domain";

export interface PublicOrderTrackingDTO {
  id: string;
  status: OrderStatus;
  shippingMethod: ShippingMethod;
  subtotalCents: number;
  shippingCents: number;
  discountCents: number;
  totalCents: number;
  distanceKm: number;
  deliverySlotStart: string;
  deliverySlotEnd: string;
  meltingEstimateMinutes: number;
  recipientFirstName: string;
  destinationCity: string;
  items: Array<{
    id: string;
    name: string;
    quantity: number;
    imageUrl: string;
    slug: string;
    lineTotalCents: number;
  }>;
  createdAt: string;
  updatedAt: string;
}

function maskFirstName(fullName?: string): string {
  const first = (fullName ?? "").trim().split(/\s+/)[0];
  if (!first) return "Pelanggan";
  return first;
}

export async function GET(request: NextRequest) {
  try {
    const rawId = request.nextUrl.searchParams.get("id")?.trim() ?? "";
    if (!rawId) {
      return jsonError(400, "MISSING_ORDER_ID", "Masukkan nomor pesanan terlebih dahulu.");
    }

    const normalized = rawId.replace(/^#/, "").trim().toLowerCase();

    if (!isSupabaseMode()) {
      const db = readMockDb();
      const order = db.orders.find((o) => o.id.toLowerCase() === normalized);
      if (!order) {
        return jsonError(
          404,
          "ORDER_NOT_FOUND",
          `Pesanan "${rawId}" tidak ditemukan. Periksa kembali nomor pesanan Anda.`
        );
      }

      const dto: PublicOrderTrackingDTO = {
        id: order.id,
        status: order.status,
        shippingMethod: order.shippingMethod,
        subtotalCents: order.subtotalCents,
        shippingCents: order.shippingCents,
        discountCents: order.discountCents,
        totalCents: order.totalCents,
        distanceKm: order.distanceKm,
        deliverySlotStart: order.deliverySlotStart,
        deliverySlotEnd: order.deliverySlotEnd,
        meltingEstimateMinutes: order.meltingEstimateMinutes,
        recipientFirstName: maskFirstName(order.deliveryAddress?.fullName),
        destinationCity: order.deliveryAddress?.city || "Indonesia",
        items: order.items.map((item) => ({
          id: item.id,
          name: item.productNameSnapshot,
          quantity: item.quantity,
          imageUrl: item.productImageSnapshot,
          slug: item.productSlugSnapshot,
          lineTotalCents: item.lineTotalCents,
        })),
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
      };

      return jsonOk(dto);
    }

    const admin = createSupabaseAdminClient();
    const { data: row, error } = await admin
      .from("orders")
      .select(
        "id, status, shipping_method, subtotal_cents, shipping_cents, discount_cents, total_cents, distance_km, delivery_slot_start, delivery_slot_end, melting_estimate_minutes, delivery_address, created_at, updated_at, order_items(id, product_name_snapshot, quantity, product_image_snapshot, product_slug_snapshot, line_total_cents)"
      )
      .ilike("id", normalized)
      .maybeSingle();

    if (error) {
      throw new Error(`Gagal mencari pesanan: ${error.message}`);
    }
    if (!row) {
      return jsonError(
        404,
        "ORDER_NOT_FOUND",
        `Pesanan "${rawId}" tidak ditemukan. Periksa kembali nomor pesanan Anda.`
      );
    }

    const addr = (row.delivery_address ?? {}) as { fullName?: string; city?: string };
    const orderItems = Array.isArray(row.order_items) ? row.order_items : [];

    const dto: PublicOrderTrackingDTO = {
      id: row.id,
      status: row.status as OrderStatus,
      shippingMethod: row.shipping_method as ShippingMethod,
      subtotalCents: row.subtotal_cents,
      shippingCents: row.shipping_cents,
      discountCents: row.discount_cents ?? 0,
      totalCents: row.total_cents,
      distanceKm: row.distance_km ?? 0,
      deliverySlotStart: row.delivery_slot_start,
      deliverySlotEnd: row.delivery_slot_end,
      meltingEstimateMinutes: row.melting_estimate_minutes ?? 180,
      recipientFirstName: maskFirstName(addr.fullName),
      destinationCity: addr.city || "Indonesia",
      items: orderItems.map((it: Record<string, unknown>) => ({
        id: String(it.id),
        name: String(it.product_name_snapshot ?? ""),
        quantity: Number(it.quantity ?? 1),
        imageUrl: String(it.product_image_snapshot ?? "/images/products/placeholder.svg"),
        slug: String(it.product_slug_snapshot ?? ""),
        lineTotalCents: Number(it.line_total_cents ?? 0),
      })),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };

    return jsonOk(dto);
  } catch (err) {
    return handleApiError(err);
  }
}
