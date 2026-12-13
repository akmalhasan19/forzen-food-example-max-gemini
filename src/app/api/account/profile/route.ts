import type { NextRequest } from "next/server";
import { z } from "zod";
import { handleApiError, jsonOk } from "@/lib/supabase/api-utils";
import { requireAuth } from "@/lib/supabase/auth-guard";
import { isSupabaseMode } from "@/lib/supabase/config";
import { mapDbProfile } from "@/lib/supabase/mappers";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { MockUserRepository } from "@/services/adapters/mock/user.repository.mock";

const UpdateProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Nama lengkap minimal 2 karakter.")
    .optional(),
  phone: z.string().trim().optional(),
});

export async function GET() {
  try {
    const user = await requireAuth();
    return jsonOk(user);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const user = await requireAuth();
    const rawBody = await request.json();
    const parsed = UpdateProfileSchema.parse(rawBody);

    if (!isSupabaseMode()) {
      const updated = await new MockUserRepository().updateProfile(
        user.id,
        parsed
      );
      return jsonOk(updated);
    }

    const supabase = await createSupabaseServerClient();
    const updatePayload: { full_name?: string; phone?: string } = {};
    if (parsed.fullName !== undefined) {
      updatePayload.full_name = parsed.fullName;
    }
    if (parsed.phone !== undefined) {
      updatePayload.phone = parsed.phone;
    }

    const { data, error } = await supabase
      .from("profiles")
      .update(updatePayload)
      .eq("id", user.id)
      .select("*")
      .single();

    if (error) {
      throw new Error(`Gagal memperbarui profil: ${error.message}`);
    }

    return jsonOk(mapDbProfile(data));
  } catch (err) {
    return handleApiError(err);
  }
}
