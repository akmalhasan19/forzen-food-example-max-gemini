"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { toast } from "sonner";
import { HeroImageCarousel } from "@/components/features/hero/hero-image-carousel";
import { RecommendationStrip } from "@/components/features/recommendations/recommendation-strip";
import { StockBadge } from "@/components/shared/stock-badge";
import { WishlistButton } from "@/components/shared/wishlist-button";
import { ScrollRevealGroup } from "@/components/shared/animate-on-scroll";
import { useProductsQuery } from "@/hooks/queries/use-products-query";
import { useInventoryQuery } from "@/hooks/queries/use-inventory-query";
import { useCartStore } from "@/store/cart-store";
import { DEFAULT_FILTERS } from "@/lib/constants/filters";
import { formatPrice } from "@/lib/utils/currency";
import { formatWeight } from "@/lib/utils/weight";
import type { Category, Product } from "@/types/domain";

interface HomeInteractiveShowcaseProps {
  initialProducts: Product[];
  categories: Category[];
}

const HOME_TABS = [
  { slug: "all", label: "Semua", icon: null, iconColor: "" },
  { slug: "meats", label: "Daging", icon: "restaurant", iconColor: "text-red-400" },
  { slug: "seafood", label: "Seafood", icon: "set_meal", iconColor: "text-blue-400" },
  { slug: "vegetables", label: "Sayuran", icon: "spa", iconColor: "text-green-500" },
  {
    slug: "frozen-meals",
    label: "Olahan",
    icon: "lunch_dining",
    iconColor: "text-orange-400",
  },
] as const;

export function HomeInteractiveShowcase({
  initialProducts,
  categories,
}: HomeInteractiveShowcaseProps) {
  const [selectedSlug, setSelectedSlug] = useState<string>("all");
  const addItem = useCartStore((s) => s.addItem);
  const cartItems = useCartStore((s) => s.items);

  const productsQuery = useProductsQuery(DEFAULT_FILTERS, initialProducts);
  const inventoryQuery = useInventoryQuery({ refetchInterval: 15_000 });

  const liveProducts = useMemo(
    () =>
      (productsQuery.data ?? initialProducts).map((p) => ({
        ...p,
        inventoryAvailable: inventoryQuery.data?.[p.id] ?? p.inventoryAvailable,
      })),
    [productsQuery.data, initialProducts, inventoryQuery.data]
  );

  const categoryById = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const categoryIdBySlug = useMemo(
    () => new Map(categories.map((c) => [c.slug, c.id])),
    [categories]
  );

  const displayedProducts = useMemo(() => {
    if (selectedSlug === "all") {
      return liveProducts.slice(0, 4);
    }
    const targetCatId = categoryIdBySlug.get(selectedSlug);
    if (!targetCatId) return liveProducts.slice(0, 4);
    return liveProducts.filter((p) => p.categoryId === targetCatId).slice(0, 4);
  }, [liveProducts, selectedSlug, categoryIdBySlug]);

  return (
    <>
      {/* Hero Section */}
      <section className="pt-32 pb-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-8">
            <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-bold leading-tight">
              Cold &amp; Fresh <br />
              Kualitas{" "}
              <span className="relative inline-block z-10">
                Premium
                <svg
                  className="absolute w-full h-3 -bottom-1 left-0 -z-10 text-[#93C572]"
                  preserveAspectRatio="none"
                  viewBox="0 0 100 20"
                >
                  <path
                    d="M0 15 Q 50 25 100 15"
                    fill="none"
                    opacity="0.6"
                    stroke="currentColor"
                    strokeWidth="12"
                  />
                </svg>
              </span>
            </h1>
            <p className="text-lg text-gray-500 dark:text-gray-400 max-w-md">
              Temukan pilihan makanan beku premium — dari daging segar, seafood
              pilihan, hingga sayuran dan olahan siap masak. Diantar dengan
              rantai dingin.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link
                href="/products"
                className="bg-black dark:bg-white text-white dark:text-black px-8 py-4 rounded-2xl font-semibold text-lg hover:shadow-xl transform hover:-translate-y-1 transition-all duration-300 flex items-center gap-2"
              >
                Belanja Sekarang
                <span className="material-icons-round">arrow_forward</span>
              </Link>
              <Link
                href="/products?temp=frozen"
                className="bg-white dark:bg-zinc-800 text-gray-900 dark:text-white border border-gray-200 dark:border-gray-700 px-8 py-4 rounded-2xl font-semibold text-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-all duration-300 flex items-center gap-2"
              >
                <span className="material-icons-round text-[#93C572]">
                  ac_unit
                </span>
                Jelajahi Rantai Dingin
              </Link>
            </div>
            <div className="pt-8 flex items-center gap-6">
              <div className="flex -space-x-3">
                <div className="w-11 h-11 rounded-full border-2 border-white dark:border-zinc-900 bg-teal-600 text-white flex items-center justify-center text-xs font-bold">
                  SW
                </div>
                <div className="w-11 h-11 rounded-full border-2 border-white dark:border-zinc-900 bg-emerald-600 text-white flex items-center justify-center text-xs font-bold">
                  AP
                </div>
                <div className="w-11 h-11 rounded-full border-2 border-white dark:border-zinc-900 bg-amber-600 text-white flex items-center justify-center text-xs font-bold">
                  RK
                </div>
                <div className="w-11 h-11 rounded-full border-2 border-white dark:border-zinc-900 bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-xs font-bold text-gray-500 dark:text-gray-400">
                  +2k
                </div>
              </div>
              <div className="text-sm font-medium">
                <span className="block text-gray-900 dark:text-white text-lg font-bold">
                  4.9/5
                </span>
                <span className="text-gray-500 dark:text-gray-400">
                  Pelanggan Puas
                </span>
              </div>
            </div>
          </div>

          {/* Hero Image Card */}
          <div className="-mt-12 lg:-mt-16">
            <HeroImageCarousel />
          </div>
        </div>
      </section>

      {/* Collections Section */}
      <section className="py-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollRevealGroup className="flex flex-col md:flex-row justify-between items-end mb-8 gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-gray-900 dark:text-white mb-2">
              Koleksi Kami
            </h2>
            <p className="text-gray-500 dark:text-gray-400">
              Jelajahi kategori produk beku terbaik.
            </p>
          </div>
          <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-2 w-full md:w-auto">
            {HOME_TABS.map((tab) => {
              const isActive = selectedSlug === tab.slug;
              return (
                <button
                  key={tab.slug}
                  type="button"
                  onClick={() => setSelectedSlug(tab.slug)}
                  className={`reveal-slide-from-right border-0 px-5 py-3 rounded-2xl font-medium text-sm whitespace-nowrap transition-colors flex items-center gap-2 cursor-pointer ${
                    isActive
                      ? "bg-black text-white dark:bg-white dark:text-black shadow-md"
                      : "bg-white dark:bg-zinc-800 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
                  }`}
                >
                  {tab.icon && (
                    <span
                      className={`material-icons-round text-base ${tab.iconColor}`}
                    >
                      {tab.icon}
                    </span>
                  )}
                  {tab.label}
                </button>
              );
            })}
          </div>
        </ScrollRevealGroup>

        {/* Product Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {displayedProducts.map((product) => {
            const category = categoryById.get(product.categoryId);
            const cartQty =
              cartItems.find((item) => item.productId === product.id)?.qty ?? 0;
            const atLimit =
              product.inventoryAvailable <= 0 ||
              cartQty >= product.inventoryAvailable;

            return (
              <div
                key={product.id}
                className="group bg-white dark:bg-zinc-800 rounded-3xl p-6 border border-gray-100 dark:border-gray-800 hover:shadow-xl dark:hover:shadow-2xl dark:hover:shadow-black/50 transition-all duration-300 flex flex-col relative overflow-hidden"
              >
                <WishlistButton
                  productId={product.id}
                  productName={product.name}
                  className="absolute top-8 right-8 z-10"
                />
                <Link href={`/products/${product.slug}`} className="block">
                  <div className="h-48 w-full rounded-2xl mb-4 relative overflow-hidden bg-slate-100">
                    <Image
                      alt={product.name}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-cover transform group-hover:scale-105 transition duration-500"
                      src={product.imageUrl}
                    />
                  </div>
                </Link>

                <div className="flex flex-col flex-grow">
                  <div className="flex justify-between items-start gap-2 mb-2">
                    <div className="min-w-0">
                      <p className="text-xs text-gray-400 font-medium uppercase tracking-wider mb-1">
                        {category?.name ?? "ColdFresh"}
                      </p>
                      <Link href={`/products/${product.slug}`}>
                        <h3 className="font-display font-bold text-lg text-gray-900 dark:text-white leading-tight line-clamp-2 group-hover:text-teal-600 transition-colors">
                          {product.name}
                        </h3>
                      </Link>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 mb-4">
                    <StockBadge quantity={product.inventoryAvailable} />
                    <span className="text-xs text-slate-500">
                      {formatWeight(product.weightGrams)}
                    </span>
                  </div>

                  <div className="mt-auto flex justify-between items-center gap-2">
                    <span className="font-display font-bold text-xl text-gray-900 dark:text-white">
                      {formatPrice(product.priceCents)}
                    </span>
                    <button
                      type="button"
                      aria-label={`Tambah ${product.name} ke keranjang`}
                      disabled={atLimit}
                      onClick={() => {
                        addItem(product);
                        toast.success(`${product.name} ditambahkan ke keranjang`);
                      }}
                      className="w-11 h-11 rounded-2xl bg-[#93C572] text-white hover:bg-green-700 shadow-md flex items-center justify-center transition-all duration-200 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <span className="material-icons-round">add</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-12 flex justify-center">
          <Link
            href="/products"
            className="px-8 py-3 rounded-2xl bg-transparent border-2 border-black dark:border-white text-black dark:text-white font-semibold hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors duration-300"
          >
            Lihat Semua Produk
          </Link>
        </div>
      </section>

      {/* Banner Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="bg-black dark:bg-zinc-800 rounded-[3rem] p-8 md:p-16 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-gray-800 dark:bg-gray-700 rounded-full transform translate-x-1/2 -translate-y-1/2 opacity-50" />
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-gray-800 dark:bg-gray-700 rounded-full transform -translate-x-1/2 translate-y-1/2 opacity-50" />
          <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
            <div className="text-white">
              <h2 className="font-display text-4xl md:text-5xl font-bold mb-6">
                Paket Seafood Segar
              </h2>
              <p className="text-gray-400 text-lg mb-8 max-w-sm">
                Nikmati kesegaran salmon, udang, dan ikan pilihan langsung dari
                laut. Dibekukan cepat, kualitas terjaga.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Link
                  href="/products?category=seafood"
                  className="bg-[#93C572] text-white px-8 py-4 rounded-2xl font-bold hover:bg-green-700 transition-colors shadow-lg shadow-green-700/20 text-center"
                >
                  Pesan Sekarang
                </Link>
                <div className="flex items-center gap-4 px-4 py-2">
                  <div className="bg-gray-800 p-3 rounded-xl">
                    <span className="material-icons-round text-[#93C572]">
                      ac_unit
                    </span>
                  </div>
                  <div>
                    <p className="font-bold text-sm">Jaminan Rantai Dingin</p>
                    <p className="text-xs text-gray-400">
                      Suhu stabil -18°C hingga ke rumah Anda
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <div className="relative flex justify-center">
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent z-10 rounded-3xl" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                alt="Paket Seafood"
                className="relative z-0 w-3/4 md:w-full object-contain transform rotate-6 hover:rotate-0 transition duration-700 drop-shadow-2xl rounded-3xl"
                src="https://images.unsplash.com/photo-1615141982883-c7ad0e69fd62?w=600&h=500&fit=crop&q=80"
              />
              <div className="absolute top-4 right-4 md:right-10 bg-white/10 backdrop-blur-md border border-white/20 text-white p-4 rounded-2xl z-20">
                <span className="block text-xs uppercase tracking-widest text-[#93C572] mb-1">
                  Pilihan Segar
                </span>
                <span className="font-bold text-xl">Seafood Beku</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Recommendations */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <RecommendationStrip initialProducts={initialProducts} />
      </div>
    </>
  );
}
