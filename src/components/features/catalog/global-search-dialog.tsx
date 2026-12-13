"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Loader2, Search, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { StockBadge } from "@/components/shared/stock-badge";
import { TEMPERATURE_OPTIONS } from "@/lib/constants/filters";
import { formatPrice } from "@/lib/utils/currency";
import { getProductService } from "@/services/product.service";

interface GlobalSearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const QUICK_SUGGESTIONS = ["Salmon", "Ayam", "Lasagna", "Halal", "Sayuran"];

export function GlobalSearchDialog({
  open,
  onOpenChange,
}: GlobalSearchDialogProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 200);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const focusTimer = setTimeout(() => {
      inputRef.current?.focus();
    }, 30);
    return () => clearTimeout(focusTimer);
  }, [open]);

  const { data: results = [], isFetching } = useQuery({
    queryKey: ["products", "search", debouncedQuery],
    queryFn: () => getProductService().search(debouncedQuery, 6),
    enabled: open && debouncedQuery.length > 0,
    staleTime: 15_000,
  });

  const handleDialogOpenChange = (nextOpen: boolean) => {
    setActiveIndex(-1);
    onOpenChange(nextOpen);
  };

  const navigateAndClose = (href: string) => {
    setActiveIndex(-1);
    onOpenChange(false);
    router.push(href);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      if (results.length === 0) return;
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      if (results.length === 0) return;
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? results.length - 1 : prev - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (activeIndex >= 0 && results[activeIndex]) {
        navigateAndClose(`/products/${results[activeIndex].slug}`);
      } else if (query.trim()) {
        navigateAndClose(`/products?q=${encodeURIComponent(query.trim())}`);
      }
    }
  };

  const trimmed = query.trim();

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="sm:max-w-xl p-0 gap-0 overflow-hidden"
      >
        <DialogHeader className="sr-only">
          <DialogTitle>Cari Produk ColdFresh</DialogTitle>
          <DialogDescription>
            Temukan makanan beku, seafood, daging, dan sayuran segar.
          </DialogDescription>
        </DialogHeader>

        {/* Search Input Bar */}
        <div className="flex items-center gap-3 border-b px-4 py-3">
          <Search className="h-5 w-5 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(-1);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Cari makanan beku, salmon, ayam, halal..."
            aria-label="Cari produk"
            className="flex-1 bg-transparent text-sm sm:text-base outline-none placeholder:text-slate-400"
          />
          {isFetching && (
            <Loader2 className="h-4 w-4 animate-spin text-teal-600 shrink-0" />
          )}
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setActiveIndex(-1);
              }}
              aria-label="Hapus pencarian"
              className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-flex items-center rounded border bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
            ESC
          </kbd>
        </div>

        {/* Results / Empty / Suggestions */}
        <div className="max-h-[60vh] overflow-y-auto p-3">
          {!trimmed ? (
            <div className="space-y-3 p-2">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Pencarian Populer
              </p>
              <div className="flex flex-wrap gap-2">
                {QUICK_SUGGESTIONS.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-teal-500 hover:bg-teal-50 hover:text-teal-700 transition-colors"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          ) : debouncedQuery.length === 0 || isFetching ? (
            <div className="py-8 text-center text-sm text-slate-500">
              Mencari produk...
            </div>
          ) : results.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <p className="text-sm font-medium text-slate-700">
                Tidak ada produk yang cocok dengan &ldquo;{debouncedQuery}&rdquo;.
              </p>
              <p className="text-xs text-slate-500">
                Coba kata kunci lain atau jelajahi seluruh katalog kami.
              </p>
            </div>
          ) : (
            <ul role="listbox" className="space-y-1">
              {results.map((product, index) => {
                const tempInfo = TEMPERATURE_OPTIONS.find(
                  (t) => t.value === product.temperatureRequirement
                );
                const isHalal = product.dietTags.includes("halal");
                const isActive = index === activeIndex;

                return (
                  <li key={product.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onClick={() => navigateAndClose(`/products/${product.slug}`)}
                      className={`w-full flex items-center gap-3 rounded-xl p-2.5 text-left transition-colors ${
                        isActive
                          ? "bg-teal-50 ring-1 ring-teal-500/40"
                          : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                        <Image
                          src={product.imageUrl}
                          alt={product.name}
                          fill
                          sizes="48px"
                          className="object-cover"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {product.name}
                        </p>
                        <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                          {tempInfo && (
                            <Badge
                              className={`${tempInfo.color} border-0 text-[10px] px-1.5 py-0`}
                            >
                              {tempInfo.label}
                            </Badge>
                          )}
                          {isHalal && (
                            <Badge
                              variant="outline"
                              className="text-[10px] px-1.5 py-0 border-emerald-200 text-emerald-700 bg-emerald-50"
                            >
                              Halal
                            </Badge>
                          )}
                          <StockBadge quantity={product.inventoryAvailable} />
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold text-slate-900">
                          {formatPrice(product.priceCents)}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer CTA */}
        {trimmed && (
          <div className="border-t bg-slate-50/70 px-4 py-2.5">
            <button
              type="button"
              onClick={() =>
                navigateAndClose(`/products?q=${encodeURIComponent(trimmed)}`)
              }
              className="flex w-full items-center justify-between text-sm font-medium text-teal-700 hover:text-teal-800"
            >
              <span>Lihat semua hasil untuk &ldquo;{trimmed}&rdquo;</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
