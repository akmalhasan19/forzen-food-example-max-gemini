import type { NextRequest } from "next/server";
import { z } from "zod";
import { isAllowedProductImageUrl } from "@/lib/constants/media";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  handleApiError,
  jsonError,
  jsonOk,
} from "@/lib/supabase/api-utils";
import { requireAdmin } from "@/lib/supabase/auth-guard";
import { isSupabaseMode } from "@/lib/supabase/config";
import { mapDbProduct } from "@/lib/supabase/mappers";
import { MockProductRepository } from "@/services/adapters/mock/product.repository.mock";
import { querySellableInventorySnapshot } from "@/services/server/supabase-queries";

const CreateProductApiSchema = z.object({
  categoryId: z.string().trim().min(1, "Kategori wajib dipilih."),
  name: z.string().trim().min(2, "Nama produk minimal 2 karakter.").max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug harus format kebab-case huruf kecil."
    ),
  description: z.string().trim().min(10, "Deskripsi minimal 10 karakter.").max(2000),
  imageUrl: z
    .string()
    .trim()
    .refine(
      isAllowedProductImageUrl,
      "URL gambar tidak diizinkan (gunakan /images/... atau host HTTPS yang diizinkan)."
    ),
  priceCents: z.number().int().min(0, "Harga tidak boleh negatif."),
  weightGrams: z.number().int().positive("Berat harus lebih dari 0 gram."),
  temperatureRequirement: z.enum(["frozen", "chilled", "ambient"]),
  dietTags: z
    .array(z.enum(["vegan", "keto", "gluten_free", "high_protein", "halal"]))
    .default([]),
  isActive: z.boolean().optional().default(true),
});

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const search = request.nextUrl.searchParams.get("search") ?? undefined;

    if (!isSupabaseMode()) {
      const products = await new MockProductRepository().listAllForAdmin(search);
      return jsonOk(products);
    }

    const admin = createSupabaseAdminClient();
    const [{ data, error }, snapshot] = await Promise.all([
      admin
        .from("products")
        .select("*")
        .order("created_at", { ascending: false }),
      querySellableInventorySnapshot(),
    ]);

    if (error) {
      throw new Error(`Gagal memuat produk admin: ${error.message}`);
    }

    let products = (data ?? []).map((row) =>
      mapDbProduct(row, snapshot[row.id] ?? 0)
    );

    const trimmed = search?.trim().toLowerCase();
    if (trimmed) {
      products = products.filter(
        (p) =>
          p.name.toLowerCase().includes(trimmed) ||
          p.slug.toLowerCase().includes(trimmed) ||
          p.description.toLowerCase().includes(trimmed)
      );
    }

    return jsonOk(products);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    const rawBody = await request.json();
    const parsed = CreateProductApiSchema.parse(rawBody);

    if (!isSupabaseMode()) {
      const created = await new MockProductRepository().create(parsed);
      return jsonOk(created, 201);
    }

    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("products")
      .insert({
        category_id: parsed.categoryId,
        name: parsed.name,
        slug: parsed.slug,
        description: parsed.description,
        image_url: parsed.imageUrl,
        price_cents: parsed.priceCents,
        weight_grams: parsed.weightGrams,
        temperature_requirement: parsed.temperatureRequirement,
        diet_tags: parsed.dietTags,
        is_active: parsed.isActive,
      })
      .select("*")
      .single();

    if (error) {
      if (error.code === "23505") {
        return jsonError(
          409,
          "DUPLICATE_SLUG",
          `Slug "${parsed.slug}" sudah digunakan produk lain.`
        );
      }
      throw new Error(`Gagal membuat produk: ${error.message}`);
    }

    return jsonOk(mapDbProduct(data, 0), 201);
  } catch (err) {
    return handleApiError(err);
  }
}
