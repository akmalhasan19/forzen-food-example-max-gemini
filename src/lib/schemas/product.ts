import { z } from "zod/v4";
import { isAllowedProductImageUrl } from "@/lib/constants/media";

export const ProductFilterSchema = z.object({
  categoryIds: z.array(z.string()).default([]),
  minPriceCents: z.number().min(0).optional(),
  maxPriceCents: z.number().min(0).optional(),
  temperature: z.array(z.enum(["frozen", "chilled", "ambient"])).optional(),
  dietTags: z
    .array(z.enum(["vegan", "keto", "gluten_free", "high_protein", "halal"]))
    .optional(),
  inStockOnly: z.boolean().optional(),
  sortBy: z
    .enum(["featured", "price_asc", "price_desc", "newest"])
    .default("featured"),
  viewMode: z.enum(["grid", "list"]).default("grid"),
});

export type ProductFilterInput = z.infer<typeof ProductFilterSchema>;

export const ProductUpsertSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama produk minimal 2 karakter")
    .max(120, "Nama produk maksimal 120 karakter"),
  slug: z
    .string()
    .trim()
    .min(2, "Slug wajib diisi")
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug harus format kebab-case huruf kecil (mis. ayam-panggang-quinoa)"
    ),
  categoryId: z.string().trim().min(1, "Kategori wajib dipilih"),
  description: z
    .string()
    .trim()
    .min(10, "Deskripsi minimal 10 karakter")
    .max(2000, "Deskripsi maksimal 2000 karakter"),
  imageUrl: z
    .string()
    .trim()
    .refine(
      isAllowedProductImageUrl,
      "URL gambar tidak diizinkan (gunakan path /images/... atau host HTTPS yang diizinkan)"
    ),
  priceIdr: z.number().finite().min(0, "Harga tidak boleh negatif"),
  weightGrams: z
    .number()
    .finite()
    .int("Berat harus bilangan bulat")
    .positive("Berat harus lebih dari 0 gram"),
  temperatureRequirement: z.enum(["frozen", "chilled", "ambient"]),
  dietTags: z
    .array(z.enum(["vegan", "keto", "gluten_free", "high_protein", "halal"]))
    .default([]),
  isActive: z.boolean().default(true),
});

export type ProductUpsertInput = z.infer<typeof ProductUpsertSchema>;
