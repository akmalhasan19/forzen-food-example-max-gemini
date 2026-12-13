import type { NextRequest } from "next/server";
import { SaveAddressSchema } from "@/lib/schemas/checkout";
import { handleApiError, jsonOk } from "@/lib/supabase/api-utils";
import { requireAuth } from "@/lib/supabase/auth-guard";
import { isSupabaseMode } from "@/lib/supabase/config";
import { mapDbAddress } from "@/lib/supabase/mappers";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { MockUserRepository } from "@/services/adapters/mock/user.repository.mock";

export async function GET() {
  try {
    const user = await requireAuth();
    if (!isSupabaseMode()) {
      const addresses = await new MockUserRepository().listAddresses(user.id);
      return jsonOk(addresses);
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("saved_addresses")
      .select("*")
      .eq("profile_id", user.id)
      .order("is_default", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) {
      throw new Error(`Gagal memuat buku alamat: ${error.message}`);
    }

    return jsonOk((data ?? []).map(mapDbAddress));
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    const rawBody = await request.json();
    const parsed = SaveAddressSchema.parse(rawBody);

    if (!isSupabaseMode()) {
      const saved = await new MockUserRepository().saveAddress(user.id, parsed);
      return jsonOk(saved, parsed.id ? 200 : 201);
    }

    const supabase = await createSupabaseServerClient();

    if (parsed.id) {
      const { data: existing, error: fetchErr } = await supabase
        .from("saved_addresses")
        .select("id, is_default")
        .eq("id", parsed.id)
        .eq("profile_id", user.id)
        .maybeSingle();

      if (fetchErr) {
        throw new Error(`Gagal memeriksa alamat: ${fetchErr.message}`);
      }
      if (!existing) {
        throw new Error("Alamat tidak ditemukan.");
      }

      const wantsDefault =
        parsed.isDefault !== undefined ? parsed.isDefault : existing.is_default;

      if (wantsDefault) {
        await supabase
          .from("saved_addresses")
          .update({ is_default: false })
          .eq("profile_id", user.id)
          .neq("id", existing.id)
          .eq("is_default", true);
      }

      const { data: updated, error: updateErr } = await supabase
        .from("saved_addresses")
        .update({
          label: parsed.label,
          full_name: parsed.fullName,
          phone: parsed.phone,
          street: parsed.street,
          city: parsed.city,
          state: parsed.state,
          zip: parsed.zip,
          lat: parsed.lat,
          lng: parsed.lng,
          is_default: wantsDefault,
        })
        .eq("id", existing.id)
        .eq("profile_id", user.id)
        .select("*")
        .single();

      if (updateErr) {
        throw new Error(`Gagal memperbarui alamat: ${updateErr.message}`);
      }

      return jsonOk(mapDbAddress(updated));
    }

    const { count } = await supabase
      .from("saved_addresses")
      .select("id", { count: "exact", head: true })
      .eq("profile_id", user.id);

    const shouldBeDefault = Boolean(parsed.isDefault) || (count ?? 0) === 0;

    if (shouldBeDefault) {
      await supabase
        .from("saved_addresses")
        .update({ is_default: false })
        .eq("profile_id", user.id)
        .eq("is_default", true);
    }

    const { data: created, error: insertErr } = await supabase
      .from("saved_addresses")
      .insert({
        profile_id: user.id,
        label: parsed.label,
        full_name: parsed.fullName,
        phone: parsed.phone,
        street: parsed.street,
        city: parsed.city,
        state: parsed.state,
        zip: parsed.zip,
        lat: parsed.lat,
        lng: parsed.lng,
        is_default: shouldBeDefault,
      })
      .select("*")
      .single();

    if (insertErr) {
      throw new Error(`Gagal menyimpan alamat: ${insertErr.message}`);
    }

    return jsonOk(mapDbAddress(created), 201);
  } catch (err) {
    return handleApiError(err);
  }
}
