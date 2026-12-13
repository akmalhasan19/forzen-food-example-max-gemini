"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useCreateProductMutation,
  useUpdateProductMutation,
} from "@/hooks/queries/use-admin-products";
import {
  LOCAL_PRODUCT_IMAGE_PRESETS,
  isAllowedProductImageUrl,
} from "@/lib/constants/media";
import { ProductUpsertSchema } from "@/lib/schemas/product";
import type {
  Category,
  DietTag,
  Product,
  TemperatureRequirement,
} from "@/types/domain";
import { toast } from "sonner";

const DIET_TAG_OPTIONS: Array<{ value: DietTag; label: string }> = [
  { value: "halal", label: "Halal" },
  { value: "high_protein", label: "Tinggi Protein" },
  { value: "gluten_free", label: "Bebas Gluten" },
  { value: "vegan", label: "Vegan" },
  { value: "keto", label: "Keto" },
];

const TEMP_OPTIONS: Array<{ value: TemperatureRequirement; label: string }> = [
  { value: "frozen", label: "Beku (-18°C)" },
  { value: "chilled", label: "Dingin (0–4°C)" },
  { value: "ambient", label: "Suhu Ruang" },
];

function slugifyName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

interface ProductFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
  categories: Category[];
}

function ProductFormBody({
  product,
  categories,
  onClose,
}: {
  product: Product | null;
  categories: Category[];
  onClose: () => void;
}) {
  const isEditing = Boolean(product);
  const createMutation = useCreateProductMutation();
  const updateMutation = useUpdateProductMutation();

  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(product));
  const [categoryId, setCategoryId] = useState(
    product?.categoryId ?? categories[0]?.id ?? ""
  );
  const [description, setDescription] = useState(product?.description ?? "");
  const [imageUrl, setImageUrl] = useState<string>(
    product?.imageUrl ?? LOCAL_PRODUCT_IMAGE_PRESETS[0].url
  );
  const [priceIdr, setPriceIdr] = useState(
    product ? String(product.priceCents * 100) : "50000"
  );
  const [weightGrams, setWeightGrams] = useState(
    product ? String(product.weightGrams) : "350"
  );
  const [temperatureRequirement, setTemperatureRequirement] =
    useState<TemperatureRequirement>(
      product?.temperatureRequirement ?? "frozen"
    );
  const [dietTags, setDietTags] = useState<DietTag[]>(
    product ? [...product.dietTags] : []
  );
  const [isActive, setIsActive] = useState(product?.isActive ?? true);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleNameChange = (nextName: string) => {
    setName(nextName);
    if (!isEditing && !slugTouched) {
      setSlug(slugifyName(nextName));
    }
  };

  const toggleDietTag = (tag: DietTag) => {
    setDietTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const parsedPrice = priceIdr.trim() === "" ? Number.NaN : Number(priceIdr);
    const parsedWeight =
      weightGrams.trim() === "" ? Number.NaN : Number(weightGrams);

    const parsed = ProductUpsertSchema.safeParse({
      name,
      slug,
      categoryId,
      description,
      imageUrl,
      priceIdr: parsedPrice,
      weightGrams: parsedWeight,
      temperatureRequirement,
      dietTags,
      isActive,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setErrors(nextErrors);
      return;
    }

    const payload = {
      name: parsed.data.name,
      slug: parsed.data.slug,
      categoryId: parsed.data.categoryId,
      description: parsed.data.description,
      imageUrl: parsed.data.imageUrl,
      priceCents: Math.round(parsed.data.priceIdr / 100),
      weightGrams: parsed.data.weightGrams,
      temperatureRequirement: parsed.data.temperatureRequirement,
      dietTags: parsed.data.dietTags,
      isActive: parsed.data.isActive,
    };

    try {
      if (isEditing && product) {
        await updateMutation.mutateAsync({ id: product.id, input: payload });
        toast.success(`Produk "${payload.name}" diperbarui`);
      } else {
        await createMutation.mutateAsync(payload);
        toast.success(`Produk "${payload.name}" ditambahkan`);
      }
      onClose();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Gagal menyimpan produk"
      );
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;
  const previewValid = isAllowedProductImageUrl(imageUrl);

  return (
    <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>
          {isEditing ? "Edit Produk" : "Tambah Produk Baru"}
        </DialogTitle>
        <DialogDescription>
          {isEditing
            ? "Perbarui detail katalog produk ColdFresh."
            : "Tambahkan produk baru ke katalog. Stok awal bernilai 0 hingga batch diterima di Inventaris."}
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="prod-name">Nama Produk</Label>
            <Input
              id="prod-name"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="Fillet Salmon Tangkapan Liar"
            />
            {errors.name && (
              <p className="text-xs text-red-600">{errors.name}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prod-slug">Slug URL</Label>
            <Input
              id="prod-slug"
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value);
              }}
              placeholder="fillet-salmon-liar"
            />
            {errors.slug && (
              <p className="text-xs text-red-600">{errors.slug}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label>Kategori</Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Pilih kategori" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.categoryId && (
              <p className="text-xs text-red-600">{errors.categoryId}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prod-price">Harga (Rp)</Label>
            <Input
              id="prod-price"
              type="number"
              min={0}
              step={100}
              value={priceIdr}
              onChange={(e) => setPriceIdr(e.target.value)}
            />
            {errors.priceIdr && (
              <p className="text-xs text-red-600">{errors.priceIdr}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prod-weight">Berat (gram)</Label>
            <Input
              id="prod-weight"
              type="number"
              min={1}
              step={1}
              value={weightGrams}
              onChange={(e) => setWeightGrams(e.target.value)}
            />
            {errors.weightGrams && (
              <p className="text-xs text-red-600">{errors.weightGrams}</p>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="prod-desc">Deskripsi</Label>
          <textarea
            id="prod-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Jelaskan komposisi, ukuran porsi, dan cara penyajian..."
            className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
          />
          {errors.description && (
            <p className="text-xs text-red-600">{errors.description}</p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
          <div className="space-y-2">
            <Label htmlFor="prod-image">URL Gambar Produk</Label>
            <Input
              id="prod-image"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="/images/products/wild-salmon.webp"
            />
            <div className="flex flex-wrap gap-1.5">
              {LOCAL_PRODUCT_IMAGE_PRESETS.map((preset) => (
                <Button
                  key={preset.url}
                  type="button"
                  size="xs"
                  variant={imageUrl === preset.url ? "default" : "outline"}
                  onClick={() => setImageUrl(preset.url)}
                >
                  {preset.label}
                </Button>
              ))}
            </div>
            {errors.imageUrl && (
              <p className="text-xs text-red-600">{errors.imageUrl}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>Pratinjau Gambar</Label>
            <div className="h-28 w-full rounded-md border bg-slate-50 flex items-center justify-center overflow-hidden">
              {previewValid ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={imageUrl}
                  alt={name || "Pratinjau produk"}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-xs text-slate-400 px-3 text-center">
                  URL gambar belum valid / di luar allowlist
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Kebutuhan Suhu</Label>
            <Select
              value={temperatureRequirement}
              onValueChange={(val) =>
                setTemperatureRequirement(val as TemperatureRequirement)
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TEMP_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Tag Diet</Label>
            <div className="flex flex-wrap gap-3 pt-1">
              {DIET_TAG_OPTIONS.map((tag) => {
                const checked = dietTags.includes(tag.value);
                return (
                  <label
                    key={tag.value}
                    className="flex items-center gap-1.5 text-sm cursor-pointer"
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={() => toggleDietTag(tag.value)}
                    />
                    <span>{tag.label}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <Checkbox
            id="prod-active"
            checked={isActive}
            onCheckedChange={(checked) => setIsActive(Boolean(checked))}
          />
          <Label htmlFor="prod-active" className="cursor-pointer">
            Produk Aktif (tampil di etalase pelanggan)
          </Label>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button
            type="submit"
            disabled={isPending}
            className="bg-teal-600 hover:bg-teal-700"
          >
            {isPending
              ? "Menyimpan..."
              : isEditing
                ? "Simpan Perubahan"
                : "Tambah Produk"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

export function ProductFormDialog({
  open,
  onOpenChange,
  product,
  categories,
}: ProductFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <ProductFormBody
          key={product?.id ?? "new"}
          product={product}
          categories={categories}
          onClose={() => onOpenChange(false)}
        />
      )}
    </Dialog>
  );
}
