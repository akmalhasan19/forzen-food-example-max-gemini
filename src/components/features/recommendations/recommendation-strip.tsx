"use client";

import { useMemo } from "react";
import { Sparkles } from "lucide-react";
import { ProductCard } from "@/components/features/catalog/product-card";
import { useProductsQuery } from "@/hooks/queries/use-products-query";
import { useInventoryQuery } from "@/hooks/queries/use-inventory-query";
import { DEFAULT_FILTERS } from "@/lib/constants/filters";
import { getRecommendations } from "@/lib/utils/recommendation";
import { useCartStore } from "@/store/cart-store";
import type { Product } from "@/types/domain";

interface RecommendationStripProps {
  initialProducts?: Product[];
}

export function RecommendationStrip({
  initialProducts,
}: RecommendationStripProps) {
  const cartItems = useCartStore((s) => s.items);
  const cartProductIds = cartItems.map((i) => i.productId);

  const productsQuery = useProductsQuery(DEFAULT_FILTERS, initialProducts);
  const inventoryQuery = useInventoryQuery({ refetchInterval: 15_000 });

  const recommendations = useMemo(() => {
    const catalog = (productsQuery.data ?? initialProducts ?? []).map((p) => ({
      ...p,
      inventoryAvailable: inventoryQuery.data?.[p.id] ?? p.inventoryAvailable,
    }));
    return getRecommendations(catalog, {
      cartProductIds,
      limit: 4,
    });
  }, [productsQuery.data, initialProducts, inventoryQuery.data, cartProductIds]);

  if (recommendations.length === 0) return null;

  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2">
        <Sparkles className="h-5 w-5 text-teal-600" />
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Rekomendasi untuk Anda
        </h2>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
        {recommendations.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
