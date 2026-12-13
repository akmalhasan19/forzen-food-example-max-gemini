"use client";

import Link from "next/link";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import { ShoppingCart, ArrowLeft, Thermometer, PackageX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Price } from "@/components/shared/price";
import { StockBadge } from "@/components/shared/stock-badge";
import { WeightBadge } from "@/components/shared/weight-badge";
import { WishlistButton } from "@/components/shared/wishlist-button";
import { CountdownTimer } from "@/components/shared/countdown-timer";
import { ProductCard } from "@/components/features/catalog/product-card";
import { useCartStore } from "@/store/cart-store";
import { useInventoryQuery } from "@/hooks/queries/use-inventory-query";
import { useProductsQuery } from "@/hooks/queries/use-products-query";
import { getProductService } from "@/services/product.service";
import { DEFAULT_FILTERS, TEMPERATURE_OPTIONS } from "@/lib/constants/filters";
import { evaluateColdChain } from "@/lib/domain/cold-chain";
import { getRecommendations } from "@/lib/utils/recommendation";
import type { Product, Category } from "@/types/domain";

interface ProductDetailClientProps {
  initialProduct: Product | null;
  slug: string;
  categories: Category[];
  allProducts: Product[];
}

export function ProductDetailClient({
  initialProduct,
  slug,
  categories,
  allProducts,
}: ProductDetailClientProps) {
  const addItem = useCartStore((s) => s.addItem);
  const cartItems = useCartStore((s) => s.items);

  const productQuery = useQuery({
    queryKey: ["product", slug],
    queryFn: () => getProductService().bySlug(slug),
    initialData: initialProduct ?? undefined,
    staleTime: 30_000,
  });

  const productsQuery = useProductsQuery(DEFAULT_FILTERS, allProducts);
  const inventoryQuery = useInventoryQuery({ refetchInterval: 15_000 });

  const resolvedProduct = productQuery.data ?? initialProduct;

  if (!resolvedProduct && productQuery.isPending) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-24 md:px-6 lg:px-8 space-y-6">
        <Skeleton className="h-6 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <Skeleton className="aspect-square rounded-xl" />
          <div className="space-y-4">
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-24 w-full" />
          </div>
        </div>
      </main>
    );
  }

  if (!resolvedProduct) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-28 text-center space-y-4">
        <PackageX className="h-16 w-16 mx-auto text-slate-300" />
        <h1 className="text-2xl font-bold text-slate-900">
          Produk Tidak Ditemukan
        </h1>
        <p className="text-sm text-slate-500">
          Produk yang Anda cari tidak tersedia atau telah dinonaktifkan.
        </p>
        <Link href="/products">
          <Button className="bg-teal-600 hover:bg-teal-700 text-white">
            Kembali ke Katalog
          </Button>
        </Link>
      </main>
    );
  }

  const liveInventory =
    inventoryQuery.data?.[resolvedProduct.id] ??
    resolvedProduct.inventoryAvailable;
  const product: Product = {
    ...resolvedProduct,
    inventoryAvailable: liveInventory,
  };

  const category =
    categories.find((c) => c.id === product.categoryId) ?? null;

  const tempInfo = TEMPERATURE_OPTIONS.find(
    (t) => t.value === product.temperatureRequirement
  );

  const coldEval = evaluateColdChain({
    items: [
      {
        unitWeightGrams: product.weightGrams,
        qty: 1,
        temperatureRequirement: product.temperatureRequirement,
      },
    ],
    method: "standard",
    distanceKm: 0,
  });

  const catalogWithLiveStock = (productsQuery.data ?? allProducts).map((p) => ({
    ...p,
    inventoryAvailable: inventoryQuery.data?.[p.id] ?? p.inventoryAvailable,
  }));

  const recommendations = getRecommendations(catalogWithLiveStock, {
    viewedProductId: product.id,
    limit: 4,
  });

  const cartQty =
    cartItems.find((i) => i.productId === product.id)?.qty ?? 0;
  const atStockLimit =
    product.inventoryAvailable <= 0 || cartQty >= product.inventoryAvailable;

  return (
    <main className="mx-auto max-w-7xl px-4 pt-28 pb-12 md:px-6 lg:px-8 space-y-8">
      <nav className="flex items-center gap-2 text-sm text-slate-500">
        <Link
          href="/products"
          className="hover:text-teal-600 flex items-center gap-1"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Produk
        </Link>
        {category && (
          <>
            <span>/</span>
            <Link
              href={`/products?category=${category.slug}`}
              className="hover:text-teal-600"
            >
              {category.name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-slate-900">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="aspect-square rounded-xl bg-slate-100 relative overflow-hidden">
          <Image
            src={product.imageUrl}
            alt={product.name}
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover"
            priority
            style={{ viewTransitionName: `product-image-${product.id}` }}
          />
          {product.flashSaleEndsAt && (
            <div className="absolute top-4 left-4">
              <Badge className="bg-orange-500 text-white border-0 text-base px-3 py-1">
                Promo
              </Badge>
            </div>
          )}
        </div>

        <div className="space-y-5">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-slate-900">
              {product.name}
            </h1>
            {category && (
              <p className="text-sm text-slate-500 mt-1">{category.name}</p>
            )}
          </div>

          <Price cents={product.priceCents} size="lg" />

          {product.flashSaleEndsAt && (
            <div className="flex items-center gap-3 p-3 bg-orange-50 rounded-lg border border-orange-200">
              <span className="text-sm font-medium text-orange-700">
                Promo berakhir dalam:
              </span>
              <CountdownTimer endsAt={product.flashSaleEndsAt} />
            </div>
          )}

          <p className="text-slate-600 leading-relaxed">
            {product.description}
          </p>

          <div className="flex items-center gap-3 flex-wrap">
            <StockBadge quantity={product.inventoryAvailable} />
            <WeightBadge grams={product.weightGrams} />
            {tempInfo && (
              <Badge className={`${tempInfo.color} border-0`}>
                {tempInfo.label}
              </Badge>
            )}
          </div>

          {product.dietTags.length > 0 && (
            <div className="flex gap-2 flex-wrap">
              {product.dietTags.map((tag) => (
                <Badge key={tag} variant="outline" className="capitalize">
                  {tag.replace("_", " ")}
                </Badge>
              ))}
            </div>
          )}

          <Separator />

          <div className="flex items-center gap-3 p-3 bg-cyan-50 rounded-lg border border-cyan-200">
            <Thermometer className="h-5 w-5 text-cyan-600 shrink-0" />
            <div>
              <p className="text-sm font-medium text-cyan-800">
                Estimasi Rantai Dingin (Pengiriman Standar)
              </p>
              <p className="text-xs text-cyan-600">
                Margin aman: ~{coldEval.safetyMarginMinutes} menit | Status:{" "}
                <span
                  className={
                    coldEval.status.variant === "safe"
                      ? "text-green-600 font-semibold"
                      : coldEval.status.variant === "warning"
                        ? "text-amber-600 font-semibold"
                        : "text-red-600 font-semibold"
                  }
                >
                  {coldEval.status.label}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              size="lg"
              onClick={() => addItem(product)}
              disabled={atStockLimit}
              className="w-full md:w-auto bg-teal-600 hover:bg-teal-700 text-white"
            >
              <ShoppingCart className="h-5 w-5 mr-2" />
              {product.inventoryAvailable <= 0
                ? "Stok Habis"
                : cartQty >= product.inventoryAvailable
                  ? `Maksimal Stok (${product.inventoryAvailable})`
                  : "Tambah ke Keranjang"}
            </Button>
            <WishlistButton
              productId={product.id}
              productName={product.name}
              variant="button"
            />
          </div>
        </div>
      </div>

      {recommendations.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">
            Anda mungkin juga suka
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {recommendations.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
