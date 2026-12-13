"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Headphones,
  Leaf,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Star,
  Truck,
  Zap,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import { WishlistButton } from "@/components/shared/wishlist-button";
import { useProductsQuery } from "@/hooks/queries/use-products-query";
import { useInventoryQuery } from "@/hooks/queries/use-inventory-query";
import { useCartStore } from "@/store/cart-store";
import { DEFAULT_FILTERS } from "@/lib/constants/filters";
import { formatWeight } from "@/lib/utils/weight";
import type { Category, Product } from "@/types/domain";

interface HomeInteractiveShowcaseProps {
  initialProducts: Product[];
  categories: Category[];
}

type HomeCategoryTileId =
  | "seafood"
  | "beef"
  | "chicken"
  | "veggies"
  | "fruits"
  | "other";

const HOME_CATEGORY_TILES: Array<{
  id: HomeCategoryTileId;
  label: string;
  image: string;
  scaleClass: string;
  shopHref: string;
}> = [
  {
    id: "seafood",
    label: "Ikan & Seafood",
    image: "/images/home/cat-seafood.jpg",
    scaleClass: "scale-[1.64]",
    shopHref: "/products?category=seafood",
  },
  {
    id: "beef",
    label: "Daging Sapi",
    image: "/images/home/cat-beef.jpg",
    scaleClass: "scale-[1.34]",
    shopHref: "/products?category=meats&q=sapi",
  },
  {
    id: "chicken",
    label: "Daging Ayam",
    image: "/images/home/cat-chicken.jpg",
    scaleClass: "scale-[1.18]",
    shopHref: "/products?category=meats&q=ayam",
  },
  {
    id: "veggies",
    label: "Sayuran Segar",
    image: "/images/home/cat-veggies.jpg",
    scaleClass: "scale-[1.12]",
    shopHref: "/products?category=vegetables",
  },
  {
    id: "fruits",
    label: "Buah-Buahan",
    image: "/images/home/cat-fruits.png",
    scaleClass: "scale-[0.94]",
    shopHref: "/products?category=desserts",
  },
  {
    id: "other",
    label: "Bahan Lainnya",
    image: "/images/home/cat-other.jpg",
    scaleClass: "scale-[1.52]",
    shopHref: "/products?category=healthy-essentials",
  },
];

const TRUST_FEATURES = [
  {
    icon: Leaf,
    title: "100% Fresh",
    subtitle: "Langsung dari Petani",
  },
  {
    icon: Truck,
    title: "Pengiriman Cepat",
    subtitle: "Sampai ke Rumah",
  },
  {
    icon: ShieldCheck,
    title: "Kualitas Terjamin",
    subtitle: "Tanpa Pengawet",
  },
  {
    icon: Headphones,
    title: "CS Responsif",
    subtitle: "24/7",
  },
] as const;

const FEATURED_HOME_SLUGS = [
  "salmon-fillet-premium",
  "daging-sapi-tenderloin",
  "dada-ayam-fillet",
  "ikan-kembung-segar",
];

const BEST_SELLER_SLUGS = new Set([
  "daging-sapi-tenderloin",
  "wild-salmon-fillets",
  "beef-lasagna",
  "grass-fed-beef-burgers",
]);

const CUSTOMER_AVATARS = [
  { src: "/images/home/avatar-1.jpg", alt: "Pelanggan Freshly 1" },
  { src: "/images/home/avatar-2.jpg", alt: "Pelanggan Freshly 2" },
  { src: "/images/home/avatar-3.jpg", alt: "Pelanggan Freshly 3" },
  { src: "/images/home/avatar-4.jpg", alt: "Pelanggan Freshly 4" },
];

function formatNumberId(cents: number): string {
  return new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(cents * 100);
}

function formatUnitSuffix(weightGrams: number): string {
  if (weightGrams === 1000) return "/kg";
  return `/${formatWeight(weightGrams)}`;
}

export function HomeInteractiveShowcase({
  initialProducts,
  categories,
}: HomeInteractiveShowcaseProps) {
  const router = useRouter();
  const [activeTile, setActiveTile] = useState<HomeCategoryTileId>("seafood");
  const [isFilteringByTile, setIsFilteringByTile] = useState(false);

  const addItem = useCartStore((s) => s.addItem);
  const applyPromo = useCartStore((s) => s.applyPromo);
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

  const categoryIdBySlug = useMemo(
    () => new Map(categories.map((c) => [c.slug, c.id])),
    [categories]
  );

  const featuredProducts = useMemo(() => {
    const bySlug = new Map(liveProducts.map((p) => [p.slug, p]));
    const curated = FEATURED_HOME_SLUGS.map((slug) => bySlug.get(slug)).filter(
      (p): p is Product => Boolean(p)
    );
    if (curated.length === 4) return curated;
    const curatedIds = new Set(curated.map((p) => p.id));
    const fallback = liveProducts.filter((p) => !curatedIds.has(p.id));
    return [...curated, ...fallback].slice(0, 4);
  }, [liveProducts]);

  const displayedProducts = useMemo(() => {
    if (!isFilteringByTile) {
      return featuredProducts;
    }

    const seafoodId = categoryIdBySlug.get("seafood");
    const meatsId = categoryIdBySlug.get("meats");
    const vegId = categoryIdBySlug.get("vegetables");
    const dessertsId = categoryIdBySlug.get("desserts");
    const healthyId = categoryIdBySlug.get("healthy-essentials");
    const frozenId = categoryIdBySlug.get("frozen-meals");

    let filtered: Product[] = [];
    switch (activeTile) {
      case "seafood":
        filtered = liveProducts.filter((p) => p.categoryId === seafoodId);
        filtered.sort((a, b) => {
          const aRank = FEATURED_HOME_SLUGS.indexOf(a.slug);
          const bRank = FEATURED_HOME_SLUGS.indexOf(b.slug);
          return (aRank === -1 ? 99 : aRank) - (bRank === -1 ? 99 : bRank);
        });
        break;
      case "beef":
        filtered = liveProducts.filter(
          (p) =>
            /sapi|beef|kambing|lamb/i.test(`${p.name} ${p.slug}`) ||
            (p.categoryId === meatsId && !/ayam|chicken/i.test(p.name))
        );
        filtered.sort((a, b) => {
          const aRank = a.slug === "daging-sapi-tenderloin" ? 0 : 1;
          const bRank = b.slug === "daging-sapi-tenderloin" ? 0 : 1;
          return aRank - bRank;
        });
        break;
      case "chicken":
        filtered = liveProducts.filter((p) =>
          /ayam|chicken/i.test(`${p.name} ${p.slug}`)
        );
        filtered.sort((a, b) => {
          const aRank = a.slug === "dada-ayam-fillet" ? 0 : 1;
          const bRank = b.slug === "dada-ayam-fillet" ? 0 : 1;
          return aRank - bRank;
        });
        break;
      case "veggies":
        filtered = liveProducts.filter((p) => p.categoryId === vegId);
        break;
      case "fruits":
        filtered = liveProducts.filter(
          (p) =>
            /buah|fruit|açaí|acai/i.test(`${p.name} ${p.description}`) ||
            p.categoryId === dessertsId
        );
        break;
      case "other":
        filtered = liveProducts.filter(
          (p) => p.categoryId === healthyId || p.categoryId === frozenId
        );
        break;
    }

    return (filtered.length > 0 ? filtered : featuredProducts).slice(0, 4);
  }, [activeTile, isFilteringByTile, liveProducts, featuredProducts, categoryIdBySlug]);

  const activeTileMeta = HOME_CATEGORY_TILES.find((t) => t.id === activeTile);

  const handleTileClick = (tileId: HomeCategoryTileId) => {
    if (isFilteringByTile && activeTile === tileId) {
      setIsFilteringByTile(false);
      setActiveTile("seafood");
      return;
    }
    setActiveTile(tileId);
    setIsFilteringByTile(true);
  };

  const handleClaimFirstPurchasePromo = () => {
    const result = applyPromo("FRESH20");
    if (result.ok) {
      toast.success(
        "Voucher FRESH20 (Diskon 20%) aktif! Otomatis terpasang saat checkout."
      );
    }
    router.push("/products");
  };

  return (
    <div className="bg-[#F8FAF5] text-[#162019] overflow-x-clip">
      {/* ══════════════════════ HERO SECTION (FULL-BLEED UNDER TRANSPARENT NAV) ══════════════════════ */}
      <section className="relative bg-[#FAF9F6] overflow-hidden">
        {/* Full-bleed atmospheric sage + studio food photography layer extending all the way behind the navbar */}
        <div className="relative min-h-[555px] sm:min-h-[575px] lg:min-h-[600px] flex items-center pt-[82px]">
          {/* Right-weighted full-bleed Hero Photography (100% seamless, zero fog over food) */}
          <div className="absolute inset-0 pointer-events-none select-none overflow-hidden">
            <div className="absolute inset-0 bg-[#FAF9F6]" />

            {/* Desktop Full-Bleed Hero Food Photo (spans full width so zero left seam!) */}
            <div className="hidden md:block absolute inset-0">
              <Image
                src="/images/home/hero-fresh-spread.jpg"
                alt="Ikan salmon, daging sapi segar, dan ikan laut di atas es kristal"
                fill
                priority
                sizes="100vw"
                className="object-cover object-[74%_32%] scale-[1.06] translate-y-6 origin-[72%_56%] saturate-[1.18] contrast-[1.06]"
              />
              {/* Soft top fade in the first 72px so navbar text stays crisp while sage ambient flows behind it */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-24"
                style={{
                  background:
                    "linear-gradient(180deg, rgba(246,249,243,0.72) 0%, rgba(246,249,243,0.28) 55%, rgba(246,249,243,0) 100%)",
                }}
              />
              {/* Tight left-only feathering (0% opacity by x=44% so salmon, lemon, beef & fish stay 100% crystal sharp and vivid!) */}
              <div
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(90deg, #FAF9F6 0%, #FAF9F6 26%, rgba(250,249,246,0.92) 33%, rgba(250,249,246,0.45) 39%, rgba(250,249,246,0) 46%)",
                }}
              />
              {/* Subtle botanical green grounding beneath ice & lemon on bottom-right */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-24"
                style={{
                  background:
                    "linear-gradient(0deg, rgba(132,170,115,0.28) 0%, rgba(164,196,148,0.08) 55%, rgba(164,196,148,0) 100%)",
                }}
              />
            </div>

            {/* Mobile soft sage ambient backdrop */}
            <div className="md:hidden absolute inset-0 bg-gradient-to-b from-[#FAF9F6] via-[#EEF5EA] to-[#F8FAF5]" />
          </div>

          {/* Handwritten "Segar Setiap Hari" callout with curved arrow */}
          <div
            aria-hidden="true"
            className="hidden md:flex flex-col items-center absolute top-[106px] right-[3.5%] lg:right-[4%] z-20 pointer-events-none select-none"
          >
            <span
              className="text-[24px] lg:text-[27px] font-bold text-[#225229] leading-[1.02] text-center -rotate-6"
              style={{ fontFamily: "var(--font-handwriting)" }}
            >
              Segar
              <br />
              Setiap Hari
            </span>
            <svg
              width="52"
              height="48"
              viewBox="0 0 52 48"
              fill="none"
              className="text-[#225229] -mt-0.5 mr-6"
            >
              <path
                d="M42 2C39 18 27 31 9 38"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
              <path
                d="M16 31.5L8.5 38.5L17.5 41.5"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          {/* Sculpted Dual-Curve Organic Cream Wave at bottom of Hero matching reference */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1440 96"
            fill="none"
            preserveAspectRatio="none"
            className="hidden md:block absolute -bottom-px inset-x-0 w-full h-[64px] lg:h-[76px] z-20 pointer-events-none"
          >
            <path
              d="M0 96V64C120 64 250 56 365 44C440 36 490 50 560 66C660 88 830 88 990 76C1130 66 1235 64 1320 50C1375 41 1412 24 1440 12V96H0Z"
              fill="#F8FAF5"
            />
          </svg>

          {/* Left Foreground Copy & CTA */}
          <div className="relative z-20 w-full max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8 pt-6 pb-16 sm:pt-8 sm:pb-20 lg:pb-24">
            <div className="max-w-[490px] space-y-5">
              <h1 className="font-display text-[44px] sm:text-[54px] lg:text-[64px] font-extrabold tracking-[-0.032em] leading-[1.06] text-[#152019]">
                Fresh Food,
                <br />
                Healthier{" "}
                <span className="relative inline-block text-[#1E4E26]">
                  You
                  {/* Exact double-brush curved green underline matching reference */}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 156 22"
                    fill="none"
                    preserveAspectRatio="none"
                    className="absolute -bottom-2.5 left-[-2%] w-[104%] h-[16px]"
                  >
                    <path
                      d="M4 10.5C44 4.2 104 3.6 151 9.4"
                      stroke="#59A343"
                      strokeWidth="4.2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M90 16.5C114 14.8 134 15.2 146 17.5"
                      stroke="#59A343"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </h1>

              <p className="text-[15px] sm:text-[16px] text-[#46544A] leading-[1.6] max-w-[395px] pt-1">
                Dapatkan ikan, daging, dan bahan makanan segar langsung dari
                sumbernya, kini lebih mudah dan cepat sampai di rumah!
              </p>

              <div className="pt-2">
                <Link
                  href="/products"
                  className="inline-flex items-center gap-3 rounded-full bg-[#1F4E26] hover:bg-[#173C1D] text-white px-8 py-3.5 text-[15px] font-semibold shadow-[0_10px_24px_rgba(31,78,38,0.25)] hover:shadow-[0_14px_28px_rgba(31,78,38,0.34)] hover:-translate-y-0.5 transition-all duration-200"
                >
                  Belanja Sekarang
                  <ArrowRight className="h-[17px] w-[17px]" strokeWidth={2.2} />
                </Link>
              </div>

              {/* Social Proof Avatars */}
              <div className="pt-2.5 flex items-center gap-3.5">
                <div className="flex -space-x-2">
                  {CUSTOMER_AVATARS.map((avatar) => (
                    <div
                      key={avatar.src}
                      className="relative w-9 h-9 rounded-full overflow-hidden ring-2 ring-white shadow-xs bg-[#E2F0DB]"
                    >
                      <Image
                        src={avatar.src}
                        alt={avatar.alt}
                        fill
                        sizes="36px"
                        className="object-cover"
                      />
                    </div>
                  ))}
                </div>
                <div className="text-[13px] leading-[1.32] text-[#48564C]">
                  <span className="font-semibold text-[#1A261E] block">
                    99k+ pelanggan
                  </span>
                  <span>sudah percaya</span>
                </div>
              </div>
            </div>

            {/* Mobile Hero Visual */}
            <div className="md:hidden mt-8 relative rounded-[24px] overflow-hidden aspect-[16/10] shadow-[0_12px_30px_rgba(24,52,29,0.1)] border border-[#E5EDE1]">
              <Image
                src="/images/home/hero-fresh-spread.jpg"
                alt="Ikan salmon, daging sapi segar, dan ikan laut di atas es kristal"
                fill
                sizes="100vw"
                className="object-cover object-right saturate-[1.12]"
              />
              <div
                aria-hidden="true"
                className="absolute top-3 right-4 text-xl font-bold text-[#225429] leading-tight text-center -rotate-6"
                style={{ fontFamily: "var(--font-handwriting)" }}
              >
                Segar Setiap Hari
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════ FLOATING 6-CATEGORY BAR (FLUSH ACTIVE TILE + BOLD ICONS) ══════════════════════ */}
      <section
        aria-label="Kategori produk segar"
        className="relative z-20 max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8 mt-2 md:mt-3"
      >
        <div className="bg-white rounded-[22px] shadow-[0_8px_32px_rgba(24,52,29,0.055)] border border-[#EDF2EA] overflow-hidden">
          <div className="grid grid-cols-3 md:grid-cols-6">
            {HOME_CATEGORY_TILES.map((tile, idx) => {
              const isSelected = activeTile === tile.id;
              const prevSelected =
                idx > 0 && activeTile === HOME_CATEGORY_TILES[idx - 1].id;
              const showLeftDivider = idx > 0 && !isSelected && !prevSelected;

              return (
                <button
                  key={tile.id}
                  type="button"
                  onClick={() => handleTileClick(tile.id)}
                  aria-pressed={isSelected}
                  className={`group relative flex flex-col items-center justify-center gap-2.5 py-5 sm:py-6 px-2 transition-all duration-200 cursor-pointer focus:outline-none ${
                    isSelected
                      ? "bg-[#E2F0DA] rounded-[20px] text-[#17281B]"
                      : "bg-transparent text-[#1E2A22] hover:bg-[#F5F9F2]"
                  }`}
                >
                  {/* Short centered vertical hairline matching reference */}
                  {showLeftDivider && (
                    <span
                      aria-hidden="true"
                      className="hidden md:block absolute left-0 top-1/2 -translate-y-1/2 h-14 w-px bg-[#EBF0E8]"
                    />
                  )}

                  <div className="relative w-16 h-12 sm:w-[76px] sm:h-[54px] flex items-center justify-center overflow-visible">
                    <Image
                      src={tile.image}
                      alt=""
                      fill
                      sizes="80px"
                      className={`object-contain mix-blend-multiply transition-transform duration-200 ${tile.scaleClass} group-hover:scale-[1.22]`}
                    />
                  </div>
                  <span
                    className={`text-[13px] sm:text-[13.5px] text-center leading-tight whitespace-nowrap ${
                      isSelected
                        ? "font-bold text-[#17261B]"
                        : "font-semibold text-[#233027]"
                    }`}
                  >
                    {tile.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ══════════════════════ 4-COLUMN TRUST VALUE STRIP ══════════════════════ */}
      <section
        aria-label="Keunggulan layanan Freshly"
        className="max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8 mt-5"
      >
        <div className="bg-[#EEF3EA] rounded-[20px] px-5 py-5 sm:py-6 border border-[#E5EDE0]">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-0 lg:divide-x lg:divide-[#DCE5D7]">
            {TRUST_FEATURES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-center justify-start lg:justify-center gap-3.5 lg:px-5"
                >
                  <Icon
                    className="w-7 h-7 text-[#225429] shrink-0"
                    strokeWidth={1.75}
                  />
                  <div className="min-w-0">
                    <p className="font-display font-bold text-[14px] text-[#17211B] leading-snug">
                      {item.title}
                    </p>
                    <p className="text-[12.5px] text-[#56645A] leading-snug">
                      {item.subtitle}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ══════════════════════ FRESH PICKS FOR YOU ══════════════════════ */}
      <section className="max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8 mt-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E5F2DF] px-3 py-1 text-[11.5px] font-bold text-[#225429]">
              <Sparkles className="h-3.5 w-3.5 text-[#3F8D34]" />
              Pilihan Terbaik
            </span>
            <h2 className="font-display text-[28px] sm:text-[34px] font-extrabold tracking-[-0.025em] text-[#152019] leading-tight">
              Fresh Picks for You
            </h2>
            <div className="flex flex-wrap items-center gap-2.5">
              <p className="text-[14px] text-[#5B695F]">
                {isFilteringByTile && activeTileMeta
                  ? `Menampilkan produk pilihan untuk kategori ${activeTileMeta.label}.`
                  : "Produk segar pilihan, langsung dari sumber terbaik."}
              </p>
              {isFilteringByTile && (
                <button
                  type="button"
                  onClick={() => {
                    setIsFilteringByTile(false);
                    setActiveTile("seafood");
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#225429] bg-[#E5F2DF] hover:bg-[#D7E9CE] px-2.5 py-0.5 rounded-full transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  Pilihan Utama
                </button>
              )}
            </div>
          </div>

          <Link
            href={
              isFilteringByTile && activeTileMeta
                ? activeTileMeta.shopHref
                : "/products"
            }
            className="self-start sm:self-auto inline-flex items-center gap-2 rounded-full border border-[#2C3E31]/35 bg-white hover:border-[#225429] hover:bg-[#EFF6EC] px-5 py-2.5 text-[13.5px] font-semibold text-[#17211B] transition-colors shrink-0"
          >
            Lihat Semua
            <ArrowRight className="h-4 w-4" strokeWidth={2} />
          </Link>
        </div>

        {/* 4-Column Product Card Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {displayedProducts.map((product) => {
            const isBestSeller = BEST_SELLER_SLUGS.has(product.slug);
            const cartQty =
              cartItems.find((item) => item.productId === product.id)?.qty ?? 0;
            const atLimit =
              product.inventoryAvailable <= 0 ||
              cartQty >= product.inventoryAvailable;

            return (
              <div
                key={product.id}
                className="group bg-white rounded-[20px] border border-[#EDF2EA] shadow-[0_6px_24px_rgba(24,52,29,0.05)] hover:shadow-[0_14px_34px_rgba(24,52,29,0.09)] hover:-translate-y-1 transition-all duration-300 overflow-hidden flex flex-col"
              >
                {/* Product Image Container */}
                <div className="relative aspect-[4/3] w-full bg-[#F5F7F3] overflow-hidden">
                  {/* Top-Left Fresh / Best Seller Badge */}
                  <div className="absolute top-3 left-3 z-10">
                    {isBestSeller ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F7DF94] text-[#8B5D0B] px-2.5 py-0.5 text-[11px] font-bold shadow-xs">
                        <Star className="h-3 w-3 fill-[#D48D11] text-[#D48D11]" />
                        Best Seller
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-[#59BC34] text-white px-2.5 py-0.5 text-[11px] font-bold shadow-xs">
                        Fresh
                      </span>
                    )}
                  </div>

                  {/* Subtle Wishlist Heart on hover */}
                  <div className="absolute top-2.5 right-2.5 z-10 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                    <WishlistButton
                      productId={product.id}
                      productName={product.name}
                    />
                  </div>

                  <Link
                    href={`/products/${product.slug}`}
                    className="block w-full h-full"
                  >
                    <Image
                      src={product.imageUrl}
                      alt={product.name}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </Link>
                </div>

                {/* Card Details */}
                <div className="p-4 sm:p-5 flex flex-col flex-1">
                  <Link href={`/products/${product.slug}`}>
                    <h3 className="font-display font-bold text-[16.5px] sm:text-[17px] text-[#17211B] leading-snug line-clamp-2 min-h-[44px] group-hover:text-[#225429] transition-colors">
                      {product.name}
                    </h3>
                  </Link>

                  <div className="mt-auto pt-3 flex items-center justify-between gap-2">
                    <div className="flex items-baseline gap-1 min-w-0">
                      <span className="text-[13px] font-medium text-[#3C4A40]">
                        Rp
                      </span>
                      <span className="font-display font-extrabold text-[19px] sm:text-[20px] tracking-tight text-[#162019]">
                        {formatNumberId(product.priceCents)}
                      </span>
                      <span className="text-[12px] text-[#7D8B81] font-medium">
                        {formatUnitSuffix(product.weightGrams)}
                      </span>
                    </div>

                    <button
                      type="button"
                      aria-label={`Tambah ${product.name} ke keranjang`}
                      disabled={atLimit}
                      onClick={() => {
                        addItem(product);
                        toast.success(`${product.name} ditambahkan ke keranjang`);
                      }}
                      className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#245A2B] hover:bg-[#1B4521] text-white flex items-center justify-center shadow-[0_4px_12px_rgba(36,90,43,0.28)] transition-all duration-200 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
                    >
                      <ShoppingCart className="w-[17px] h-[17px]" strokeWidth={2} />
                      {cartQty > 0 && (
                        <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#DC3226] text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
                          {cartQty}
                        </span>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ══════════════════════ PROMO BANNER (DISKON 20%) ══════════════════════ */}
      <section className="max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8 mt-14 mb-16">
        <div className="relative rounded-[28px] overflow-hidden bg-[#214324] min-h-[245px] sm:min-h-[268px] flex items-center shadow-[0_16px_42px_rgba(24,52,29,0.14)]">
          {/* Rustic basket photo shifted slightly left of the far-right corner so script sits in clean dark green space */}
          <div className="absolute inset-0">
            <div className="absolute inset-y-0 right-0 md:right-[10%] w-full md:w-[76%]">
              <Image
                src="/images/home/promo-basket-banner.jpg"
                alt="Keranjang sayuran segar tomat, selada, dan wortel"
                fill
                sizes="(max-width: 1200px) 100vw, 1000px"
                className="object-cover object-[78%_55%] brightness-[1.06] saturate-[1.12]"
              />
            </div>
            {/* Left deep forest green fade for crisp white typography */}
            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(90deg, #1E3F21 0%, #214424 32%, rgba(33,68,36,0.75) 44%, rgba(33,68,36,0) 56%)",
              }}
            />
            {/* Right deep forest green edge blend so handwritten text sits cleanly like the reference */}
            <div
              aria-hidden="true"
              className="hidden md:block absolute inset-y-0 right-0 w-[22%] bg-gradient-to-l from-[#1E3F21] via-[#1E3F21]/80 to-transparent"
            />
          </div>

          {/* Handwritten right overlay callout in clean dark forest space */}
          <div
            aria-hidden="true"
            className="hidden md:flex flex-col items-center absolute top-8 right-6 lg:right-9 z-20 pointer-events-none select-none"
          >
            <span
              className="text-[22px] lg:text-[26px] font-bold text-white leading-[1.05] text-center -rotate-6 drop-shadow-[0_2px_8px_rgba(0,0,0,0.4)]"
              style={{ fontFamily: "var(--font-handwriting)" }}
            >
              Mulai hidup
              <br />
              lebih sehat
            </span>
            <svg
              width="40"
              height="34"
              viewBox="0 0 40 34"
              fill="none"
              className="text-white/95 mt-0.5 mr-6"
            >
              <path
                d="M34 3C30 14 21 22 7 27"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <path
                d="M14 21L6.5 27.5L15 30"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          {/* Left Promo Content */}
          <div className="relative z-10 p-7 sm:p-10 lg:p-12 max-w-[460px] space-y-3.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F7CA48] text-[#1D291C] px-3.5 py-1 text-xs font-extrabold shadow-xs">
              <Zap className="h-3.5 w-3.5 fill-[#D97706] text-[#D97706]" />
              Promo Spesial
            </span>

            <div className="space-y-1">
              <h2 className="font-display text-[36px] sm:text-[44px] font-extrabold text-white tracking-[-0.03em] leading-[1.05]">
                Diskon 20%
              </h2>
              <p className="text-white/95 text-[17px] sm:text-[20px] font-medium">
                untuk pembelian pertama!
              </p>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={handleClaimFirstPurchasePromo}
                className="inline-flex items-center gap-2 rounded-full bg-white hover:bg-[#EFF6EC] text-[#18301B] px-6 py-3 text-sm font-bold shadow-[0_6px_20px_rgba(0,0,0,0.18)] hover:-translate-y-0.5 active:scale-95 transition-all duration-200 cursor-pointer"
              >
                Belanja Sekarang
                <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
