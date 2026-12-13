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
import type { Database } from "@/types/database";

const UpdateProductApiSchema = z.object({
  categoryId: z.string().trim().min(1).optional(),
  name: z.string().trim().min(2).max(120).optional(),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug harus format kebab-case.")
    .optional(),
  description: z.string().trim().min(10).max(2000).optional(),
  imageUrl: z
    .string()
    .trim()
    .refine(
      isAllowedProductImageUrl,
      "URL gambar tidak diizinkan (gunakan /images/... atau host HTTPS yang diizinkan)."
    )
    .optional(),
  priceCents: z.number().int().min(0).optional(),
  weightGrams: z.number().int().positive().optional(),
  temperatureRequirement: z.enum(["frozen", "chilled", "ambient"]).optional(),
  dietTags: z
    .array(z.enum(["vegan", "keto", "gluten_free", "high_protein", "halal"]))
    .optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const rawBody = await request.json();
    const parsed = UpdateProductApiSchema.parse(rawBody);

    if (!isSupabaseMode()) {
      const updated = await new MockProductRepository().update(id, parsed);
      return jsonOk(updated);
    }

    const admin = createSupabaseAdminClient();
    const patch: Database["public"]["Tables"]["products"]["Update"] = {};
    if (parsed.categoryId !== undefined) patch.category_id = parsed.categoryId;
    if (parsed.name !== undefined) patch.name = parsed.name;
    if (parsed.slug !== undefined) patch.slug = parsed.slug;
    if (parsed.description !== undefined) patch.description = parsed.description;
    if (parsed.imageUrl !== undefined) patch.image_url = parsed.imageUrl;
    if (parsed.priceCents !== undefined) patch.price_cents = parsed.priceCents;
    if (parsed.weightGrams !== undefined) patch.weight_grams = parsed.weightGrams;
    if (parsed.temperatureRequirement !== undefined) {
      patch.temperature_requirement = parsed.temperatureRequirement;
    }
    if (parsed.dietTags !== undefined) patch.diet_tags = parsed.dietTags;
    if (parsed.isActive !== undefined) patch.is_active = parsed.isActive;

    const { data, error } = await admin
      .from("products")
      .update(patch)
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (error) {
      if (error.code === "23505") {
        return jsonError(
          409,
          "DUPLICATE_SLUG",
          "Slug sudah digunakan produk lain."
        );
      }
      throw new Error(`Gagal memperbarui produk: ${error.message}`);
    }
    if (!data) {
      return jsonError(404, "PRODUCT_NOT_FOUND", "Produk tidak ditemukan.");
    }

    const snapshot = await querySellableInventorySnapshot();
    return jsonOk(mapDbProduct(data, snapshot[data.id] ?? 0));
  } catch (err) {
    return handleApiError(err);
  }
}
