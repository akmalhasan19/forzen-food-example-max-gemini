import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartItem, CartState, Product, ShippingMethod } from "@/types/domain";
import { calculateShippingCents } from "@/lib/domain/cold-chain";
import { evaluatePromoCode, normalizePromoCode } from "@/lib/domain/promo";

function normalizeCartItems(rawItems: unknown): CartItem[] {
  if (!Array.isArray(rawItems)) return [];
  return rawItems.map((raw) => {
    const item = raw as Partial<CartItem>;
    return {
      productId: String(item.productId ?? ""),
      qty: typeof item.qty === "number" && item.qty > 0 ? item.qty : 1,
      unitPriceCents: typeof item.unitPriceCents === "number" ? item.unitPriceCents : 0,
      unitWeightGrams: typeof item.unitWeightGrams === "number" ? item.unitWeightGrams : 0,
      temperatureRequirement: item.temperatureRequirement ?? "frozen",
      name: String(item.name ?? ""),
      imageUrl: String(item.imageUrl ?? ""),
      slug: String(item.slug ?? ""),
      brand: item.brand,
    };
  });
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      promoCode: null,

      addItem: (product: Product, qty = 1) => {
        if (qty <= 0 || product.inventoryAvailable <= 0) return;

        set((state) => {
          const existing = state.items.find((i) => i.productId === product.id);
          if (existing) {
            const cappedQty = Math.min(existing.qty + qty, product.inventoryAvailable);
            if (cappedQty <= 0) return state;
            return {
              items: state.items.map((i) =>
                i.productId === product.id
                  ? {
                      ...i,
                      qty: cappedQty,
                      temperatureRequirement:
                        product.temperatureRequirement ?? i.temperatureRequirement,
                    }
                  : i
              ),
            };
          }

          const cappedQty = Math.min(qty, product.inventoryAvailable);
          const newItem: CartItem = {
            productId: product.id,
            qty: cappedQty,
            unitPriceCents: product.priceCents,
            unitWeightGrams: product.weightGrams,
            temperatureRequirement: product.temperatureRequirement ?? "frozen",
            name: product.name,
            imageUrl: product.imageUrl,
            slug: product.slug,
          };
          return { items: [...state.items, newItem] };
        });
      },

      updateQty: (productId: string, qty: number, maxStock?: number) => {
        set((state) => {
          if (qty <= 0) {
            return { items: state.items.filter((i) => i.productId !== productId) };
          }
          const cappedQty =
            maxStock !== undefined ? Math.min(qty, Math.max(0, maxStock)) : qty;
          if (cappedQty <= 0) {
            return { items: state.items.filter((i) => i.productId !== productId) };
          }
          return {
            items: state.items.map((i) =>
              i.productId === productId ? { ...i, qty: cappedQty } : i
            ),
          };
        });
      },

      removeItem: (productId: string) => {
        set((state) => ({
          items: state.items.filter((i) => i.productId !== productId),
        }));
      },

      clearCart: () => set({ items: [], promoCode: null }),

      applyPromo: (rawCode: string) => {
        const normalized = normalizePromoCode(rawCode);
        if (!normalized) {
          return { ok: false, message: "Masukkan kode promo terlebih dahulu." };
        }
        const evalResult = evaluatePromoCode(normalized, Math.max(get().subtotalCents(), 100));
        if (!evalResult.valid) {
          return {
            ok: false,
            message: evalResult.error ?? "Kode promo tidak valid.",
          };
        }
        set({ promoCode: evalResult.code });
        return {
          ok: true,
          message: `Voucher ${evalResult.code} (${evalResult.percentOff}% OFF) aktif!`,
        };
      },

      clearPromo: () => set({ promoCode: null }),

      subtotalCents: () => {
        return get().items.reduce(
          (sum, item) => sum + item.unitPriceCents * item.qty,
          0
        );
      },

      discountCents: () => {
        const subtotal = get().subtotalCents();
        if (subtotal <= 0) return 0;
        return evaluatePromoCode(get().promoCode, subtotal).discountCents;
      },

      totalWeightGrams: () => {
        return get().items.reduce(
          (sum, item) => sum + item.unitWeightGrams * item.qty,
          0
        );
      },

      totalItems: () => {
        return get().items.reduce((sum, item) => sum + item.qty, 0);
      },

      shippingCents: (method: ShippingMethod, distanceKm: number = 0) => {
        const totalWeight = get().totalWeightGrams();
        return calculateShippingCents(totalWeight, method, distanceKm);
      },
    }),
    {
      name: "frozen-cart-v1",
      version: 1,
      migrate: (persistedState) => {
        const typed = (persistedState ?? {}) as { items?: unknown; promoCode?: unknown };
        return {
          ...typed,
          items: normalizeCartItems(typed.items),
          promoCode: typeof typed.promoCode === "string" ? typed.promoCode : null,
        };
      },
      merge: (persistedState, currentState) => {
        const typed = (persistedState ?? {}) as { items?: unknown; promoCode?: unknown };
        return {
          ...currentState,
          items: normalizeCartItems(typed.items),
          promoCode: typeof typed.promoCode === "string" ? typed.promoCode : currentState.promoCode,
        };
      },
    }
  )
);
