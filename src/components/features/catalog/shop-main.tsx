"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SkeletonCard } from "@/components/shared/skeleton-card";
import { ProductCategoryRail } from "./product-category-rail";
import { ProductCard } from "./product-card";
import { ProductListRow } from "./product-list-row";
import { CatalogFilterSheet } from "./catalog-filter-sheet";
import { useProductsQuery } from "@/hooks/queries/use-products-query";
import { useInventoryQuery } from "@/hooks/queries/use-inventory-query";
import { useUiStore } from "@/store/ui-store";
import { getProductService } from "@/services/product.service";
import {
  DIET_TAG_OPTIONS,
  SORT_OPTIONS,
  TEMPERATURE_OPTIONS,
} from "@/lib/constants/filters";
import {
  hasActiveCatalogFilters,
  parseFiltersFromSearchParams,
  serializeFiltersToSearchParams,
} from "@/lib/domain/catalog-url";
import { formatPrice } from "@/lib/utils/currency";
import type {
  CatalogFilters,
  Category,
  Product,
  SortOption,
  ViewMode,
} from "@/types/domain";

interface ShopMainProps {
  products: Product[];
  categories: Category[];
  bestSellers?: Product[];
}

export function ShopMain({
  products: initialProducts,
  categories,
  bestSellers: initialBestSellers,
}: ShopMainProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const setUiViewMode = useUiStore((s) => s.setViewMode);

  const filters = useMemo(
    () => parseFiltersFromSearchParams(searchParams, categories),
    [searchParams, categories]
  );

  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [searchInput, setSearchInput] = useState(filters.query ?? "");

  // Sync local search input when URL `q` changes externally (e.g. GlobalSearchDialog or Reset)
  useEffect(() => {
    setSearchInput(filters.query ?? "");
  }, [filters.query]);

  const updateUrlFilters = (
    patch: Partial<CatalogFilters>,
    replace = false
  ) => {
    const next: CatalogFilters = { ...filters, ...patch };
    const nextParams = serializeFiltersToSearchParams(next, categories);
    const qs = nextParams.toString();
    const targetUrl = qs ? `${pathname}?${qs}` : pathname;
    if (replace) {
      router.replace(targetUrl, { scroll: false });
    } else {
      router.push(targetUrl, { scroll: false });
    }
  };

  // Debounce inline search bar updates into URL `?q=`
  useEffect(() => {
    const trimmed = searchInput.trim();
    const currentQuery = filters.query ?? "";
    if (trimmed === currentQuery) return;

    const timer = setTimeout(() => {
      updateUrlFilters({ query: trimmed || undefined }, true);
    }, 200);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  const isFilteredMode = hasActiveCatalogFilters(filters);

  const productsQuery = useProductsQuery(
    filters,
    isFilteredMode ? undefined : initialProducts
  );
  const inventoryQuery = useInventoryQuery({ refetchInterval: 15_000 });
  const bestSellersQuery = useQuery({
    queryKey: ["products", "best-sellers"],
    queryFn: () => getProductService().listBestSellers(8),
    initialData: initialBestSellers,
    staleTime: 60_000,
  });

  const liveProducts = useMemo(() => {
    const source = productsQuery.data ?? initialProducts;
    const merged = source.map((p) => ({
      ...p,
      inventoryAvailable: inventoryQuery.data?.[p.id] ?? p.inventoryAvailable,
    }));
    if (filters.inStockOnly) {
      return merged.filter((p) => p.inventoryAvailable > 0);
    }
    return merged;
  }, [
    productsQuery.data,
    initialProducts,
    inventoryQuery.data,
    filters.inStockOnly,
  ]);

  const liveBestSellers = useMemo(() => {
    const source =
      bestSellersQuery.data ??
      initialBestSellers ??
      [...liveProducts]
        .sort((a, b) => b.inventoryAvailable - a.inventoryAvailable)
        .slice(0, 8);
    return source.map((p) => ({
      ...p,
      inventoryAvailable: inventoryQuery.data?.[p.id] ?? p.inventoryAvailable,
    }));
  }, [bestSellersQuery.data, initialBestSellers, liveProducts, inventoryQuery.data]);

  const activeCategories = useMemo(
    () => categories.filter((c) => c.isActive),
    [categories]
  );

  const productsByCategory = useMemo(
    () =>
      activeCategories
        .map((category) => ({
          category,
          products: liveProducts.filter((p) => p.categoryId === category.id),
        }))
        .filter((group) => group.products.length > 0),
    [activeCategories, liveProducts]
  );

  const activeFilterCount =
    filters.categoryIds.length +
    (filters.dietTags?.length ?? 0) +
    (filters.temperature?.length ?? 0) +
    (filters.minPriceCents ? 1 : 0) +
    (filters.maxPriceCents ? 1 : 0) +
    (filters.inStockOnly ? 1 : 0);

  const resetAllFilters = () => {
    setSearchInput("");
    router.push(pathname, { scroll: false });
  };

  const handleViewChange = (mode: ViewMode) => {
    setUiViewMode(mode);
    updateUrlFilters({ viewMode: mode }, true);
  };

  const handleCategoryPillClick = (categoryId: string | "all" | "paling-laris") => {
    if (categoryId === "all") {
      resetAllFilters();
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (categoryId === "paling-laris") {
      if (isFilteredMode) {
        resetAllFilters();
      }
      const el = document.getElementById("paling-laris");
      el?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    const isAlreadySelected =
      filters.categoryIds.length === 1 && filters.categoryIds[0] === categoryId;
    updateUrlFilters({
      categoryIds: isAlreadySelected ? [] : [categoryId],
    });
  };

  // Build removable chips for active filters
  const categoryNameById = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const activeChips: Array<{ key: string; label: string; onRemove: () => void }> = [];
  if (filters.query) {
    activeChips.push({
      key: "q",
      label: `Cari: "${filters.query}"`,
      onRemove: () => {
        setSearchInput("");
        updateUrlFilters({ query: undefined });
      },
    });
  }
  for (const catId of filters.categoryIds) {
    activeChips.push({
      key: `cat-${catId}`,
      label: categoryNameById.get(catId) ?? catId,
      onRemove: () =>
        updateUrlFilters({
          categoryIds: filters.categoryIds.filter((id) => id !== catId),
        }),
    });
  }
  for (const tag of filters.dietTags ?? []) {
    const label =
      DIET_TAG_OPTIONS.find((opt) => opt.value === tag)?.label ?? tag;
    activeChips.push({
      key: `diet-${tag}`,
      label,
      onRemove: () => {
        const next = (filters.dietTags ?? []).filter((t) => t !== tag);
        updateUrlFilters({ dietTags: next.length > 0 ? next : undefined });
      },
    });
  }
  for (const temp of filters.temperature ?? []) {
    const label =
      TEMPERATURE_OPTIONS.find((opt) => opt.value === temp)?.label ?? temp;
    activeChips.push({
      key: `temp-${temp}`,
      label: `Suhu: ${label}`,
      onRemove: () => {
        const next = (filters.temperature ?? []).filter((t) => t !== temp);
        updateUrlFilters({ temperature: next.length > 0 ? next : undefined });
      },
    });
  }
  if (filters.minPriceCents !== undefined) {
    activeChips.push({
      key: "minPrice",
      label: `≥ ${formatPrice(filters.minPriceCents)}`,
      onRemove: () => updateUrlFilters({ minPriceCents: undefined }),
    });
  }
  if (filters.maxPriceCents !== undefined) {
    activeChips.push({
      key: "maxPrice",
      label: `≤ ${formatPrice(filters.maxPriceCents)}`,
      onRemove: () => updateUrlFilters({ maxPriceCents: undefined }),
    });
  }
  if (filters.inStockOnly) {
    activeChips.push({
      key: "inStock",
      label: "Stok tersedia",
      onRemove: () => updateUrlFilters({ inStockOnly: false }),
    });
  }

  return (
    <>
      {/* Sticky Category Pills & Controls Bar */}
      <nav className="sticky top-20 z-40 w-full bg-white/90 dark:bg-[var(--card)]/90 backdrop-blur-lg border-b border-slate-100 dark:border-white/10 py-3.5">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          {/* Category Pills */}
          <div className="overflow-x-auto hide-scrollbar">
            <div className="flex items-center gap-3 min-w-max pb-0.5">
              <button
                type="button"
                onClick={() => handleCategoryPillClick("all")}
                className={`px-5 py-2 rounded-full font-display font-medium text-sm transition-all active:scale-95 whitespace-nowrap ${
                  !isFilteredMode
                    ? "bg-primary text-primary-foreground shadow-md"
                    : "bg-white dark:bg-[var(--card)] border border-slate-200 dark:border-[var(--border)] text-primary hover:border-primary hover:bg-primary/5"
                }`}
              >
                Semua
              </button>
              <button
                type="button"
                onClick={() => handleCategoryPillClick("paling-laris")}
                className="px-5 py-2 rounded-full font-display font-medium text-sm transition-all active:scale-95 whitespace-nowrap bg-white dark:bg-[var(--card)] border border-slate-200 dark:border-[var(--border)] text-primary hover:border-primary hover:bg-primary/5"
              >
                Paling Laris
              </button>
              {activeCategories.map((cat) => {
                const isSelected = filters.categoryIds.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCategoryPillClick(cat.id)}
                    className={`px-5 py-2 rounded-full font-display font-medium text-sm transition-all active:scale-95 whitespace-nowrap ${
                      isSelected
                        ? "bg-primary text-primary-foreground shadow-md"
                        : "bg-white dark:bg-[var(--card)] border border-slate-200 dark:border-[var(--border)] text-primary hover:border-primary hover:bg-primary/5"
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Search, Filter Sheet Trigger, Sort & Grid/List Toggle */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Cari produk beku, salmon, halal..."
                aria-label="Cari katalog produk"
                className="pl-9 pr-8 h-9 bg-white dark:bg-zinc-900"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    updateUrlFilters({ query: undefined });
                  }}
                  aria-label="Bersihkan pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setFilterSheetOpen(true)}
              className="h-9 gap-1.5"
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span>
                Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
              </span>
            </Button>

            <Select
              value={filters.sortBy}
              onValueChange={(value) =>
                updateUrlFilters({ sortBy: value as SortOption })
              }
            >
              <SelectTrigger
                aria-label="Urutkan produk"
                className="w-[180px] h-9 bg-white dark:bg-zinc-900"
              >
                <SelectValue placeholder="Urutkan" />
              </SelectTrigger>
              <SelectContent>
                {SORT_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="flex rounded-md border bg-white dark:bg-zinc-900">
              <Button
                type="button"
                variant={filters.viewMode === "grid" ? "default" : "ghost"}
                size="icon"
                className="h-9 w-9 rounded-r-none"
                onClick={() => handleViewChange("grid")}
                aria-label="Tampilan grid"
              >
                <LayoutGrid className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant={filters.viewMode === "list" ? "default" : "ghost"}
                size="icon"
                className="h-9 w-9 rounded-l-none"
                onClick={() => handleViewChange("list")}
                aria-label="Tampilan daftar"
              >
                <List className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Active Filter Chips */}
          {activeChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onRemove}
                  className="inline-flex items-center gap-1 rounded-full bg-teal-50 border border-teal-200 px-3 py-1 text-xs font-medium text-teal-800 hover:bg-teal-100 transition-colors"
                >
                  <span>{chip.label}</span>
                  <X className="h-3 w-3" />
                </button>
              ))}
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 px-2 py-1"
              >
                <RotateCcw className="h-3 w-3" />
                Reset Semua
              </button>
            </div>
          )}
        </div>
      </nav>

      {/* Main Content: Mode A (Rails) vs Mode B (Filtered Grid/List) */}
      {!isFilteredMode ? (
        <div className="max-w-[1440px] mx-auto pb-24 space-y-12 sm:space-y-16 mt-24">
          <ProductCategoryRail
            id="paling-laris"
            title="Paling Laris"
            subtitle="Pilihan favorit pelanggan minggu ini"
            products={liveBestSellers}
            isFirst={true}
            enableViewTransition={false}
          />

          {productsByCategory.map(({ category, products: catProducts }) => (
            <ProductCategoryRail
              key={category.id}
              id={category.slug}
              title={category.name}
              subtitle={category.description}
              products={catProducts}
              viewAllHref={`/products?category=${category.slug}`}
            />
          ))}
        </div>
      ) : (
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-24 space-y-6">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <p className="text-sm text-slate-600">
              Menampilkan{" "}
              <span className="font-semibold text-slate-900">
                {liveProducts.length}
              </span>{" "}
              produk &bull; Stok diperbarui otomatis
            </p>
          </div>

          {productsQuery.isLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          ) : liveProducts.length === 0 ? (
            <div className="rounded-2xl border border-dashed bg-slate-50/70 py-16 px-4 text-center space-y-4">
              <p className="text-base font-semibold text-slate-800">
                Tidak ada produk yang sesuai dengan filter Anda
              </p>
              <p className="text-sm text-slate-500 max-w-md mx-auto">
                Coba ubah kata kunci pencarian, hapus beberapa filter diet/suhu,
                atau perluas rentang harga.
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={resetAllFilters}
                className="gap-1.5"
              >
                <RotateCcw className="h-4 w-4" />
                Atur Ulang Filter
              </Button>
            </div>
          ) : filters.viewMode === "grid" ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {liveProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {liveProducts.map((product) => (
                <ProductListRow key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      )}

      <CatalogFilterSheet
        open={filterSheetOpen}
        onOpenChange={setFilterSheetOpen}
        categories={activeCategories}
        filters={filters}
        onApply={(patch) => updateUrlFilters(patch)}
        onReset={resetAllFilters}
      />
    </>
  );
}
