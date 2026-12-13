import type { NextRequest } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { handleApiError, jsonOk } from "@/lib/supabase/api-utils";
import { getVerifiedServerUser } from "@/lib/supabase/auth-guard";
import { isSupabaseMode } from "@/lib/supabase/config";
import { mapDbSupportMessage } from "@/lib/supabase/mappers";
import { MockUserRepository } from "@/services/adapters/mock/user.repository.mock";

const ContactBodySchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter."),
  email: z.string().trim().email("Format email tidak valid."),
  subject: z.string().trim().min(1).default("other"),
  message: z.string().trim().min(5, "Pesan minimal 5 karakter."),
});

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.json();
    const parsed = ContactBodySchema.parse(rawBody);
    const user = await getVerifiedServerUser();

    if (!isSupabaseMode()) {
      const created = await new MockUserRepository().submitMessage({
        profileId: user?.id ?? null,
        name: parsed.name,
        email: parsed.email,
        subject: parsed.subject,
        message: parsed.message,
      });
      return jsonOk(created, 201);
    }

    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("support_messages")
      .insert({
        profile_id: user?.id ?? null,
        name: parsed.name,
        email: parsed.email,
        subject: parsed.subject || "other",
        message: parsed.message,
        status: "open",
      })
      .select("*")
      .single();

    if (error) {
      throw new Error(`Gagal mengirim pesan kontak: ${error.message}`);
    }

    return jsonOk(mapDbSupportMessage(data), 201);
  } catch (err) {
    return handleApiError(err);
  }
}
