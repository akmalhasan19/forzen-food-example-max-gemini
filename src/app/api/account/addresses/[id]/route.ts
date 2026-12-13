import type { NextRequest } from "next/server";
import { z } from "zod";
import { handleApiError, jsonError, jsonOk } from "@/lib/supabase/api-utils";
import { requireAuth } from "@/lib/supabase/auth-guard";
import { isSupabaseMode } from "@/lib/supabase/config";
import { mapDbAddress } from "@/lib/supabase/mappers";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { MockUserRepository } from "@/services/adapters/mock/user.repository.mock";

const PatchAddressSchema = z.object({
  isDefault: z.boolean().optional(),
  label: z.string().trim().min(1).optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    const rawBody = await request.json();
    const parsed = PatchAddressSchema.parse(rawBody);

    if (!isSupabaseMode()) {
      if (parsed.isDefault) {
        await new MockUserRepository().setDefaultAddress(user.id, id);
      }
      const list = await new MockUserRepository().listAddresses(user.id);
      const found = list.find((a) => a.id === id);
      if (!found) {
        return jsonError(404, "ADDRESS_NOT_FOUND", "Alamat tidak ditemukan.");
      }
      return jsonOk(found);
    }

    const supabase = await createSupabaseServerClient();
    const { data: existing, error: fetchErr } = await supabase
      .from("saved_addresses")
      .select("*")
      .eq("id", id)
      .eq("profile_id", user.id)
      .maybeSingle();

    if (fetchErr) {
      throw new Error(`Gagal memeriksa alamat: ${fetchErr.message}`);
    }
    if (!existing) {
      return jsonError(404, "ADDRESS_NOT_FOUND", "Alamat tidak ditemukan.");
    }

    if (parsed.isDefault) {
      await supabase
        .from("saved_addresses")
        .update({ is_default: false })
        .eq("profile_id", user.id)
        .neq("id", id)
        .eq("is_default", true);
    }

    const updatePayload: { is_default?: boolean; label?: string } = {};
    if (parsed.isDefault !== undefined) {
      updatePayload.is_default = parsed.isDefault;
    }
    if (parsed.label !== undefined) {
      updatePayload.label = parsed.label;
    }

    const { data: updated, error: updateErr } = await supabase
      .from("saved_addresses")
      .update(updatePayload)
      .eq("id", id)
      .eq("profile_id", user.id)
      .select("*")
      .single();

    if (updateErr) {
      throw new Error(`Gagal memperbarui alamat: ${updateErr.message}`);
    }

    return jsonOk(mapDbAddress(updated));
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;

    if (!isSupabaseMode()) {
      await new MockUserRepository().deleteAddress(user.id, id);
      return jsonOk({ deleted: true });
    }

    const supabase = await createSupabaseServerClient();
    const { data: target } = await supabase
      .from("saved_addresses")
      .select("id, is_default")
      .eq("id", id)
      .eq("profile_id", user.id)
      .maybeSingle();

    if (!target) {
      return jsonOk({ deleted: true });
    }

    const { error: deleteErr } = await supabase
      .from("saved_addresses")
      .delete()
      .eq("id", id)
      .eq("profile_id", user.id);

    if (deleteErr) {
      throw new Error(`Gagal menghapus alamat: ${deleteErr.message}`);
    }

    if (target.is_default) {
      const { data: nextDefault } = await supabase
        .from("saved_addresses")
        .select("id")
        .eq("profile_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (nextDefault) {
        await supabase
          .from("saved_addresses")
          .update({ is_default: true })
          .eq("id", nextDefault.id)
          .eq("profile_id", user.id);
      }
    }

    return jsonOk({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
