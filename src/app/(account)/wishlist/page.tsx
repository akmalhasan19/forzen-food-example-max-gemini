"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Heart, ShoppingBag } from "lucide-react";
import { ProductCard } from "@/components/features/catalog/product-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useInventoryQuery } from "@/hooks/queries/use-inventory-query";
import { useWishlist } from "@/hooks/use-wishlist";
import { getProductService } from "@/services/product.service";

export default function WishlistPage() {
  const { wishlistIds, isLoading: wishlistLoading } = useWishlist();

  const productsQuery = useQuery({
    queryKey: ["products", "wishlist", wishlistIds],
    queryFn: () => getProductService().byIds(wishlistIds),
    enabled: wishlistIds.length > 0,
    staleTime: 30_000,
  });

  const inventoryQuery = useInventoryQuery({ refetchInterval: 15_000 });

  const isLoading =
    wishlistLoading || (wishlistIds.length > 0 && productsQuery.isLoading);

  const products = (productsQuery.data ?? []).map((p) => ({
    ...p,
    inventoryAvailable: inventoryQuery.data?.[p.id] ?? p.inventoryAvailable,
  }));

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 md:px-6 lg:px-8 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Heart className="h-6 w-6 text-rose-500 fill-rose-500" />
            Wishlist Saya
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Produk favorit Anda dengan pemantauan stok real-time.
          </p>
        </div>
        <Link href="/products">
          <Button variant="outline" size="sm" className="gap-1.5">
            <ShoppingBag className="h-4 w-4" />
            Jelajahi Katalog
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-72 w-full rounded-xl" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center space-y-4">
            <Heart className="h-14 w-14 mx-auto text-slate-300" />
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-slate-900">
                Wishlist Anda masih kosong
              </h2>
              <p className="text-sm text-slate-500 max-w-sm mx-auto">
                Tekan ikon hati pada produk favorit untuk menyimpannya di sini
                dan memantau ketersediaan stoknya.
              </p>
            </div>
            <Link href="/products">
              <Button className="bg-teal-600 hover:bg-teal-700 text-white">
                Jelajahi Produk
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </main>
  );
}
