import { handleApiError, jsonOk } from "@/lib/supabase/api-utils";
import { requireAuth } from "@/lib/supabase/auth-guard";
import { isSupabaseMode } from "@/lib/supabase/config";
import { mapDbSupportMessage } from "@/lib/supabase/mappers";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { MockUserRepository } from "@/services/adapters/mock/user.repository.mock";

export async function GET() {
  try {
    const user = await requireAuth();

    if (!isSupabaseMode()) {
      const messages = await new MockUserRepository().listMessages(user.id);
      return jsonOk(messages);
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("support_messages")
      .select("*")
      .eq("profile_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      throw new Error(`Gagal memuat riwayat pesan: ${error.message}`);
    }

    return jsonOk((data ?? []).map(mapDbSupportMessage));
  } catch (err) {
    return handleApiError(err);
  }
}
