import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { MOCK_CATEGORIES } from "../src/lib/mock/categories.ts";
import { MOCK_INVENTORY_BATCHES } from "../src/lib/mock/inventory-batches.ts";
import { MOCK_PRODUCTS } from "../src/lib/mock/products.ts";
import type { Database } from "../src/types/database.ts";

/**
 * Generate a deterministic UUID v5-shaped string from a stable seed key.
 */
function deterministicUuid(namespace: string, key: string): string {
  const hash = createHash("sha256")
    .update(`${namespace}:${key}`)
    .digest();
  // Set version 4 bits and RFC 4122 variant bits
  hash[6] = (hash[6] & 0x0f) | 0x40;
  hash[8] = (hash[8] & 0x3f) | 0x80;
  const hex = hash.subarray(0, 16).toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

async function main() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const secretKey = process.env.SUPABASE_SECRET_KEY?.trim();

  if (!supabaseUrl || !secretKey) {
    console.error(
      "Error: NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SECRET_KEY wajib disetel sebelum menjalankan db:seed."
    );
    process.exit(1);
  }

  const supabase = createClient<Database>(supabaseUrl, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  const categoryIdMap = new Map<string, string>();
  const categoryRows: Database["public"]["Tables"]["categories"]["Insert"][] =
    MOCK_CATEGORIES.map((cat) => {
      const uuid = deterministicUuid("coldfresh-category", cat.id);
      categoryIdMap.set(cat.id, uuid);
      return {
        id: uuid,
        slug: cat.slug,
        name: cat.name,
        description: cat.description,
        image_url: cat.imageUrl,
        is_active: cat.isActive,
      };
    });

  const { error: catError } = await supabase
    .from("categories")
    .upsert(categoryRows, { onConflict: "slug", ignoreDuplicates: true });

  if (catError) {
    throw new Error(`Gagal menyemai categories: ${catError.message}`);
  }

  const productIdMap = new Map<string, string>();
  const productRows: Database["public"]["Tables"]["products"]["Insert"][] =
    MOCK_PRODUCTS.map((prod) => {
      const uuid = deterministicUuid("coldfresh-product", prod.id);
      productIdMap.set(prod.id, uuid);
      return {
        id: uuid,
        category_id:
          categoryIdMap.get(prod.categoryId) ??
          deterministicUuid("coldfresh-category", prod.categoryId),
        slug: prod.slug,
        name: prod.name,
        description: prod.description,
        image_url: prod.imageUrl,
        price_cents: prod.priceCents,
        weight_grams: prod.weightGrams,
        temperature_requirement: prod.temperatureRequirement,
        diet_tags: prod.dietTags,
        is_flash_sale: Boolean(prod.flashSaleEndsAt),
        flash_sale_ends_at: prod.flashSaleEndsAt ?? null,
        is_active: prod.isActive,
        created_at: prod.createdAt,
      };
    });

  const { error: prodError } = await supabase
    .from("products")
    .upsert(productRows, { onConflict: "slug", ignoreDuplicates: true });

  if (prodError) {
    throw new Error(`Gagal menyemai products: ${prodError.message}`);
  }

  const batchRows: Database["public"]["Tables"]["inventory_batches"]["Insert"][] =
    MOCK_INVENTORY_BATCHES.map((batch) => ({
      id: deterministicUuid("coldfresh-batch", batch.id),
      product_id:
        productIdMap.get(batch.productId) ??
        deterministicUuid("coldfresh-product", batch.productId),
      batch_code: batch.batchCode,
      quantity_available: batch.quantityAvailable,
      status: batch.status,
      status_reason: batch.statusReason ?? null,
      received_at: batch.receivedAt,
      expires_at: batch.expiresAt,
      storage_temp_c: batch.storageTempC,
      warehouse_location: batch.warehouseLocation,
    }));

  const { error: batchError } = await supabase
    .from("inventory_batches")
    .upsert(batchRows, { onConflict: "batch_code", ignoreDuplicates: true });

  if (batchError) {
    throw new Error(`Gagal menyemai inventory_batches: ${batchError.message}`);
  }

  console.log(
    `Seed selesai (idempoten): ${categoryRows.length} categories, ${productRows.length} products, ${batchRows.length} inventory_batches.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
