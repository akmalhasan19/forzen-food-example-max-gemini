"use client";

import { useState } from "react";
import { RotateCcw, SlidersHorizontal } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { DIET_TAG_OPTIONS, TEMPERATURE_OPTIONS } from "@/lib/constants/filters";
import type {
  CatalogFilters,
  Category,
  DietTag,
  TemperatureRequirement,
} from "@/types/domain";

interface CatalogFilterSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: Category[];
  filters: CatalogFilters;
  onApply: (next: Partial<CatalogFilters>) => void;
  onReset: () => void;
}

function CatalogFilterForm({
  categories,
  filters,
  onApply,
  onReset,
  onClose,
}: {
  categories: Category[];
  filters: CatalogFilters;
  onApply: (next: Partial<CatalogFilters>) => void;
  onReset: () => void;
  onClose: () => void;
}) {
  const [categoryIds, setCategoryIds] = useState<string[]>(filters.categoryIds);
  const [dietTags, setDietTags] = useState<DietTag[]>(filters.dietTags ?? []);
  const [temperature, setTemperature] = useState<TemperatureRequirement[]>(
    filters.temperature ?? []
  );
  const [minIdr, setMinIdr] = useState<string>(
    filters.minPriceCents ? String(Math.round(filters.minPriceCents * 100)) : ""
  );
  const [maxIdr, setMaxIdr] = useState<string>(
    filters.maxPriceCents ? String(Math.round(filters.maxPriceCents * 100)) : ""
  );
  const [inStockOnly, setInStockOnly] = useState<boolean>(
    Boolean(filters.inStockOnly)
  );

  const toggleCategory = (catId: string) => {
    setCategoryIds((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  };

  const toggleDiet = (tag: DietTag) => {
    setDietTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const toggleTemp = (temp: TemperatureRequirement) => {
    setTemperature((prev) =>
      prev.includes(temp) ? prev.filter((t) => t !== temp) : [...prev, temp]
    );
  };

  const handleApply = () => {
    const minVal = minIdr.trim() ? Number(minIdr) : NaN;
    const maxVal = maxIdr.trim() ? Number(maxIdr) : NaN;

    onApply({
      categoryIds,
      dietTags: dietTags.length > 0 ? dietTags : undefined,
      temperature: temperature.length > 0 ? temperature : undefined,
      minPriceCents:
        Number.isFinite(minVal) && minVal > 0
          ? Math.round(minVal / 100)
          : undefined,
      maxPriceCents:
        Number.isFinite(maxVal) && maxVal > 0
          ? Math.round(maxVal / 100)
          : undefined,
      inStockOnly,
    });
    onClose();
  };

  const handleReset = () => {
    onReset();
    onClose();
  };

  return (
    <>
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
        {/* Categories */}
        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-slate-900">Kategori</h4>
          <div className="grid grid-cols-1 gap-2.5">
            {categories.map((cat) => (
              <div key={cat.id} className="flex items-center gap-2.5">
                <Checkbox
                  id={`sheet-cat-${cat.id}`}
                  checked={categoryIds.includes(cat.id)}
                  onCheckedChange={() => toggleCategory(cat.id)}
                />
                <Label
                  htmlFor={`sheet-cat-${cat.id}`}
                  className="text-sm text-slate-700 cursor-pointer"
                >
                  {cat.name}
                </Label>
              </div>
            ))}
          </div>
        </div>

        <Separator />

        {/* Diet Tags */}
        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-slate-900">Preferensi Diet</h4>
          <div className="grid grid-cols-2 gap-2.5">
            {DIET_TAG_OPTIONS.map((opt) => (
              <div key={opt.value} className="flex items-center gap-2.5">
                <Checkbox
                  id={`sheet-diet-${opt.value}`}
                  checked={dietTags.includes(opt.value)}
                  onCheckedChange={() => toggleDiet(opt.value)}
                />
                <Label
                  htmlFor={`sheet-diet-${opt.value}`}
                  className="text-sm text-slate-700 cursor-pointer"
                >
                  {opt.label}
                </Label>
              </div>
            ))}
          </div>
        </div>

        <Separator />

        {/* Temperature */}
        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-slate-900">Suhu Penyimpanan</h4>
          <div className="grid grid-cols-1 gap-2.5">
            {TEMPERATURE_OPTIONS.map((opt) => (
              <div key={opt.value} className="flex items-center gap-2.5">
                <Checkbox
                  id={`sheet-temp-${opt.value}`}
                  checked={temperature.includes(opt.value)}
                  onCheckedChange={() => toggleTemp(opt.value)}
                />
                <Label
                  htmlFor={`sheet-temp-${opt.value}`}
                  className="text-sm text-slate-700 cursor-pointer"
                >
                  {opt.label}
                </Label>
              </div>
            ))}
          </div>
        </div>

        <Separator />

        {/* Price Range (IDR) */}
        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-slate-900">
            Rentang Harga (Rupiah)
          </h4>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="filter-min-price" className="text-xs text-slate-500">
                Harga Min (Rp)
              </Label>
              <Input
                id="filter-min-price"
                type="number"
                min={0}
                step={5000}
                placeholder="cth. 50000"
                value={minIdr}
                onChange={(e) => setMinIdr(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="filter-max-price" className="text-xs text-slate-500">
                Harga Maks (Rp)
              </Label>
              <Input
                id="filter-max-price"
                type="number"
                min={0}
                step={5000}
                placeholder="cth. 200000"
                value={maxIdr}
                onChange={(e) => setMaxIdr(e.target.value)}
              />
            </div>
          </div>
        </div>

        <Separator />

        {/* In Stock Only */}
        <div className="flex items-center gap-2.5">
          <Checkbox
            id="sheet-in-stock"
            checked={inStockOnly}
            onCheckedChange={(checked) => setInStockOnly(Boolean(checked))}
          />
          <Label
            htmlFor="sheet-in-stock"
            className="text-sm font-medium text-slate-800 cursor-pointer"
          >
            Hanya stok tersedia
          </Label>
        </div>
      </div>

      <SheetFooter className="border-t px-6 py-4 flex-row gap-2 sm:justify-between">
        <Button
          type="button"
          variant="outline"
          onClick={handleReset}
          className="flex-1 sm:flex-initial"
        >
          <RotateCcw className="h-4 w-4 mr-1.5" />
          Reset
        </Button>
        <Button
          type="button"
          onClick={handleApply}
          className="flex-1 bg-teal-600 hover:bg-teal-700 text-white"
        >
          Terapkan Filter
        </Button>
      </SheetFooter>
    </>
  );
}

export function CatalogFilterSheet({
  open,
  onOpenChange,
  categories,
  filters,
  onApply,
  onReset,
}: CatalogFilterSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-md flex flex-col p-0 overflow-hidden"
      >
        <SheetHeader className="px-6 py-4 border-b">
          <SheetTitle className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-teal-600" />
            Filter Katalog
          </SheetTitle>
          <SheetDescription>
            Saring produk berdasarkan kategori, diet, suhu, harga, dan ketersediaan stok.
          </SheetDescription>
        </SheetHeader>

        {open && (
          <CatalogFilterForm
            key={JSON.stringify(filters)}
            categories={categories}
            filters={filters}
            onApply={onApply}
            onReset={onReset}
            onClose={() => onOpenChange(false)}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}
