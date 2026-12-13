import { randomBytes } from "node:crypto";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { SELLER_LOCATION } from "@/lib/constants/seller";
import { evaluateColdChain } from "@/lib/domain/cold-chain";
import { buildPaymentInstructions } from "@/lib/domain/payment-instructions";
import { evaluatePromoCode } from "@/lib/domain/promo";
import { DeliveryAddressSchema } from "@/lib/schemas/checkout";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  handleApiError,
  jsonOk,
  sha256Hex,
} from "@/lib/supabase/api-utils";
import {
  getVerifiedServerUser,
  requireAuth,
} from "@/lib/supabase/auth-guard";
import { isSupabaseMode } from "@/lib/supabase/config";
import { haversineDistanceKm } from "@/lib/utils/distance";
import { MockOrderRepository } from "@/services/adapters/mock/order.repository.mock";
import { OrderServiceError } from "@/services/interfaces/order-service";
import {
  fetchOrdersWithRelations,
  fetchOrderWithRelations,
  queryDeliverySlots,
} from "@/services/server/supabase-queries";
import type { DbProduct } from "@/types/database";

const PlaceOrderBodySchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        qty: z.number().int().positive(),
      })
    )
    .min(1, "Keranjang belanja kosong."),
  shippingMethod: z.enum(["standard", "express", "priority_cold"]),
  paymentMethod: z.enum([
    "bca_va",
    "mandiri_va",
    "bni_va",
    "bri_va",
    "gopay",
    "qris",
    "credit_card",
  ]),
  deliverySlotId: z.string().min(1, "Slot pengiriman wajib dipilih."),
  deliveryAddress: DeliveryAddressSchema,
  promoCode: z.string().max(32).nullable().optional(),
});

export async function GET() {
  try {
    const user = await requireAuth();
    const orders = isSupabaseMode()
      ? await fetchOrdersWithRelations({ profileId: user.id })
      : await new MockOrderRepository().list(user.id);
    return jsonOk(orders);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.json();
    const parsed = PlaceOrderBodySchema.parse(rawBody);

    if (!isSupabaseMode()) {
      const result = await new MockOrderRepository().place(parsed);
      return jsonOk(result, 201);
    }

    const user = await getVerifiedServerUser();

    // Merge duplicate productIds deterministically
    const mergedQtyByProduct = new Map<string, number>();
    for (const item of parsed.items) {
      mergedQtyByProduct.set(
        item.productId,
        (mergedQtyByProduct.get(item.productId) ?? 0) + item.qty
      );
    }
    const productIds = Array.from(mergedQtyByProduct.keys());

    // 1. Validate delivery slot capacity
    const slots = await queryDeliverySlots();
    const selectedSlot = slots.find((s) => s.id === parsed.deliverySlotId);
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

    // 2. Fetch authoritative products from database
    const admin = createSupabaseAdminClient();
    const { data: productRows, error: prodError } = await admin
      .from("products")
      .select("*")
      .in("id", productIds)
      .eq("is_active", true);

    if (prodError) {
      throw new Error(`Gagal memuat produk pesanan: ${prodError.message}`);
    }

    const productMap = new Map<string, DbProduct>(
      (productRows ?? []).map((p) => [p.id, p])
    );

    const resolvedItems = productIds.map((productId) => {
      const product = productMap.get(productId);
      if (!product) {
        throw new OrderServiceError(
          "INVALID_PRODUCT",
          `Produk ${productId} tidak tersedia atau sudah dinonaktifkan.`
        );
      }
      const qty = mergedQtyByProduct.get(productId)!;
      return { product, qty };
    });

    // 3. Server-side distance, cold-chain guard, and authoritative pricing
    const distanceKm = haversineDistanceKm(
      SELLER_LOCATION.lat,
      SELLER_LOCATION.lng,
      parsed.deliveryAddress.lat,
      parsed.deliveryAddress.lng
    );

    const coldChain = evaluateColdChain({
      items: resolvedItems.map(({ product, qty }) => ({
        unitWeightGrams: product.weight_grams,
        qty,
        temperatureRequirement: product.temperature_requirement,
      })),
      method: parsed.shippingMethod,
      distanceKm,
    });

    if (!coldChain.isAllowed) {
      throw new OrderServiceError(
        "COLD_CHAIN_OUT_OF_RANGE",
        coldChain.blockReason ??
          "Alamat pengiriman di luar batas aman rantai dingin."
      );
    }

    const subtotalCents = resolvedItems.reduce(
      (sum, { product, qty }) => sum + product.price_cents * qty,
      0
    );
    const promoEval = evaluatePromoCode(parsed.promoCode, subtotalCents);
    const discountCents = promoEval.valid ? promoEval.discountCents : 0;
    const totalCents = Math.max(0, subtotalCents - discountCents) + coldChain.shippingCents;

    const guestToken = user
      ? undefined
      : `gt_${randomBytes(16).toString("hex")}`;
    const guestTokenHash = guestToken ? sha256Hex(guestToken) : null;

    const initialInstructions = buildPaymentInstructions(
      "COLD-FRESH",
      parsed.paymentMethod,
      parsed.deliveryAddress.phone
    );

    const rpcItems = resolvedItems.map(({ product, qty }) => ({
      product_id: product.id,
      quantity: qty,
      unit_price_cents: product.price_cents,
      line_weight_grams: product.weight_grams * qty,
      line_total_cents: product.price_cents * qty,
      product_name_snapshot: product.name,
      product_image_snapshot: product.image_url,
      product_slug_snapshot: product.slug,
    }));

    const { data: orderId, error: rpcError } = await admin.rpc(
      "place_order_fefo",
      {
        p_profile_id: user?.id ?? null,
        p_guest_token_hash: guestTokenHash,
        p_shipping_method: parsed.shippingMethod,
        p_payment_method: parsed.paymentMethod,
        p_payment_instructions:
          initialInstructions as unknown as Record<string, unknown>,
        p_subtotal_cents: subtotalCents,
        p_shipping_cents: coldChain.shippingCents,
        p_discount_cents: discountCents,
        p_total_cents: totalCents,
        p_distance_km: Number(distanceKm.toFixed(2)),
        p_delivery_slot_start: selectedSlot.startTime,
        p_delivery_slot_end: selectedSlot.endTime,
        p_delivery_address:
          parsed.deliveryAddress as unknown as Record<string, unknown>,
        p_melting_estimate_minutes: coldChain.safetyMarginMinutes,
        p_items: rpcItems,
      }
    );

    if (rpcError || !orderId) {
      const msg = rpcError?.message ?? "Gagal memproses pesanan.";
      if (msg.includes("INSUFFICIENT_STOCK:")) {
        const [, prodId, availStr] = msg.split(":");
        const prodName = productMap.get(prodId)?.name ?? prodId;
        const availableQty = Number(availStr ?? "0");
        throw new OrderServiceError(
          "INSUFFICIENT_STOCK",
          `Stok ${prodName} tidak mencukupi (tersedia ${availableQty}).`,
          { productId: prodId, productName: prodName, availableQty }
        );
      }
      if (msg.includes("SLOT_FULL")) {
        throw new OrderServiceError(
          "SLOT_FULL",
          "Slot pengiriman yang dipilih sudah penuh. Silakan pilih jadwal lain."
        );
      }
      if (msg.includes("EMPTY_CART")) {
        throw new OrderServiceError("EMPTY_CART", "Keranjang belanja kosong.");
      }
      throw new Error(msg);
    }

    // Update payment instructions with final orderId reference
    const finalInstructions = buildPaymentInstructions(
      orderId,
      parsed.paymentMethod,
      parsed.deliveryAddress.phone
    );
    await admin
      .from("orders")
      .update({
        payment_instructions:
          finalInstructions as unknown as Record<string, unknown>,
      })
      .eq("id", orderId);

    const order = await fetchOrderWithRelations(orderId);
    if (!order) {
      throw new Error("Pesanan berhasil dibuat namun gagal dimuat kembali.");
    }

    return jsonOk(
      {
        order,
        ...(guestToken ? { guestToken } : {}),
      },
      201
    );
  } catch (err) {
    return handleApiError(err);
  }
}
