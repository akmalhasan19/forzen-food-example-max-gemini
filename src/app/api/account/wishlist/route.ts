import type { NextRequest } from "next/server";
import { z } from "zod";
import { handleApiError, jsonOk } from "@/lib/supabase/api-utils";
import { requireAuth } from "@/lib/supabase/auth-guard";
import { isSupabaseMode } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { MockUserRepository } from "@/services/adapters/mock/user.repository.mock";

const ToggleWishlistSchema = z.object({
  productId: z.string().min(1, "ID produk wajib diisi."),
});

export async function GET() {
  try {
    const user = await requireAuth();
    if (!isSupabaseMode()) {
      const ids = await new MockUserRepository().listWishlistIds(user.id);
      return jsonOk(ids);
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("wishlists")
      .select("product_id")
      .eq("profile_id", user.id)
      .order("created_at", { ascending: true });

    if (error) {
      throw new Error(`Gagal memuat wishlist: ${error.message}`);
    }

    return jsonOk((data ?? []).map((row) => row.product_id));
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    const rawBody = await request.json();
    const { productId } = ToggleWishlistSchema.parse(rawBody);

    if (!isSupabaseMode()) {
      const res = await new MockUserRepository().toggleWishlist(
        user.id,
        productId
      );
      return jsonOk(res);
    }

    const supabase = await createSupabaseServerClient();
    const { data: existing, error: checkErr } = await supabase
      .from("wishlists")
      .select("product_id")
      .eq("profile_id", user.id)
      .eq("product_id", productId)
      .maybeSingle();

    if (checkErr) {
      throw new Error(`Gagal memeriksa wishlist: ${checkErr.message}`);
    }

    if (existing) {
      const { error: delErr } = await supabase
        .from("wishlists")
        .delete()
        .eq("profile_id", user.id)
        .eq("product_id", productId);
      if (delErr) {
        throw new Error(`Gagal menghapus dari wishlist: ${delErr.message}`);
      }
      return jsonOk({ isWishlisted: false });
    }

    const { error: insErr } = await supabase.from("wishlists").insert({
      profile_id: user.id,
      product_id: productId,
    });

    if (insErr) {
      throw new Error(`Gagal menambahkan ke wishlist: ${insErr.message}`);
    }

    return jsonOk({ isWishlisted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
