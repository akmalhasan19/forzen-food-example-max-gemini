import type { NextRequest } from "next/server";
import { z } from "zod";
import { handleApiError, jsonOk } from "@/lib/supabase/api-utils";
import { requireAuth } from "@/lib/supabase/auth-guard";
import { isSupabaseMode } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { MockUserRepository } from "@/services/adapters/mock/user.repository.mock";

const MergeWishlistSchema = z.object({
  productIds: z.array(z.string().min(1)).default([]),
});

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    const rawBody = await request.json();
    const { productIds } = MergeWishlistSchema.parse(rawBody);

    if (!isSupabaseMode()) {
      const merged = await new MockUserRepository().mergeWishlist(
        user.id,
        productIds
      );
      return jsonOk(merged);
    }

    const supabase = await createSupabaseServerClient();
    const uniqueIds = Array.from(new Set(productIds)).filter(Boolean);

    if (uniqueIds.length > 0) {
      // Only merge valid active product IDs to prevent FK errors
      const { data: validProducts } = await supabase
        .from("products")
        .select("id")
        .in("id", uniqueIds);

      const rows = (validProducts ?? []).map((p) => ({
        profile_id: user.id,
        product_id: p.id,
      }));

      if (rows.length > 0) {
        const { error: upsertErr } = await supabase
          .from("wishlists")
          .upsert(rows, {
            onConflict: "profile_id,product_id",
            ignoreDuplicates: true,
          });
        if (upsertErr) {
          throw new Error(`Gagal menyatukan wishlist: ${upsertErr.message}`);
        }
      }
    }

    const { data: allRows, error: listErr } = await supabase
      .from("wishlists")
      .select("product_id")
      .eq("profile_id", user.id)
      .order("created_at", { ascending: true });

    if (listErr) {
      throw new Error(`Gagal memuat wishlist: ${listErr.message}`);
    }

    return jsonOk((allRows ?? []).map((r) => r.product_id));
  } catch (err) {
    return handleApiError(err);
  }
}
