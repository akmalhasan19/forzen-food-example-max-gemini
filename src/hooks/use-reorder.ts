"use client";

import { useState } from "react";
import { toast } from "sonner";
import { getProductService } from "@/services/product.service";
import { useCartStore } from "@/store/cart-store";
import { useUiStore } from "@/store/ui-store";
import type { OrderItem } from "@/types/domain";

export function useReorder() {
  const [reordering, setReordering] = useState(false);

  const reorder = async (orderItems: ReadonlyArray<OrderItem>) => {
    if (orderItems.length === 0 || reordering) return;
    setReordering(true);

    try {
      const productService = getProductService();
      const productIds = Array.from(
        new Set(orderItems.map((item) => item.productId))
      );

      const [products, snapshot] = await Promise.all([
        productService.byIds(productIds),
        productService.inventorySnapshot(),
      ]);

      const productById = new Map(products.map((p) => [p.id, p]));
      const addItem = useCartStore.getState().addItem;

      let addedProductsCount = 0;
      const unavailableNames: string[] = [];
      const partialNotes: string[] = [];

      for (const item of orderItems) {
        const product = productById.get(item.productId);
        const currentStock =
          product !== undefined
            ? (snapshot[item.productId] ?? product.inventoryAvailable)
            : 0;

        if (!product || currentStock <= 0) {
          unavailableNames.push(item.productNameSnapshot);
          continue;
        }

        const cappedQty = Math.min(item.quantity, currentStock);
        if (cappedQty <= 0) {
          unavailableNames.push(item.productNameSnapshot);
          continue;
        }

        addItem({ ...product, inventoryAvailable: currentStock }, cappedQty);
        addedProductsCount += 1;

        if (cappedQty < item.quantity) {
          partialNotes.push(
            `${item.productNameSnapshot} disesuaikan menjadi ${cappedQty} (stok tersisa ${currentStock})`
          );
        }
      }

      if (addedProductsCount === 0) {
        toast.error(
          "Semua produk dalam pesanan ini sedang habis atau tidak tersedia."
        );
        return;
      }

      if (unavailableNames.length > 0 || partialNotes.length > 0) {
        const details = [
          ...unavailableNames.map((name) => `${name} sedang habis`),
          ...partialNotes,
        ].join("; ");
        toast.warning(
          `${addedProductsCount} produk ditambahkan ke keranjang; ${details}`
        );
      } else {
        toast.success(
          `${addedProductsCount} produk ditambahkan ke keranjang.`
        );
      }

      if (!useUiStore.getState().cartOpen) {
        useUiStore.getState().toggleCart();
      }
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Gagal memproses pesan ulang."
      );
    } finally {
      setReordering(false);
    }
  };

  return { reorder, reordering };
}
