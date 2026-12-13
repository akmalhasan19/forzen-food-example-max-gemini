import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import type { IAuthService, SignUpResult } from "@/services/interfaces/auth-service";
import type { DbProfile } from "@/types/database";
import type { UserProfile } from "@/types/domain";

function mapDbProfile(
  row: Pick<DbProfile, "id" | "email" | "full_name" | "role" | "phone" | "avatar_url">
): UserProfile {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    role: row.role,
    phone: row.phone,
    avatarUrl: row.avatar_url ?? undefined,
  };
}

async function fetchProfileForAuthUser(
  userId: string,
  fallbackEmail: string,
  fallbackName?: string
): Promise<UserProfile> {
  const supabase = createSupabaseBrowserClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, email, full_name, role, phone, avatar_url")
    .eq("id", userId)
    .maybeSingle();

  if (data) {
    return mapDbProfile(data);
  }

  return {
    id: userId,
    email: fallbackEmail,
    fullName: fallbackName || fallbackEmail.split("@")[0] || "Pelanggan",
    role: "customer",
    phone: "",
  };
}

export class SupabaseAuthRepository implements IAuthService {
  async getSessionUser(): Promise<UserProfile | null> {
    const supabase = createSupabaseBrowserClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return null;
    }

    const metaName =
      typeof user.user_metadata?.full_name === "string"
        ? user.user_metadata.full_name
        : undefined;

    return fetchProfileForAuthUser(user.id, user.email ?? "", metaName);
  }

  async signIn(email: string, password: string): Promise<UserProfile> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error || !data.user) {
      if (error?.message.toLowerCase().includes("invalid login credentials")) {
        throw new Error("Email atau kata sandi salah.");
      }
      if (error?.message.toLowerCase().includes("email not confirmed")) {
        throw new Error(
          "Email belum diverifikasi. Silakan periksa kotak masuk Anda."
        );
      }
      throw new Error(error?.message || "Gagal masuk ke akun.");
    }

    const metaName =
      typeof data.user.user_metadata?.full_name === "string"
        ? data.user.user_metadata.full_name
        : undefined;

    return fetchProfileForAuthUser(
      data.user.id,
      data.user.email ?? email.trim(),
      metaName
    );
  }

  async signUp(input: {
    fullName: string;
    email: string;
    password: string;
  }): Promise<SignUpResult> {
    const supabase = createSupabaseBrowserClient();
    const emailRedirectTo =
      typeof window !== "undefined"
        ? `${window.location.origin}/auth/callback`
        : undefined;

    const { data, error } = await supabase.auth.signUp({
      email: input.email.trim(),
      password: input.password,
      options: {
        data: {
          full_name: input.fullName.trim(),
        },
        emailRedirectTo,
      },
    });

    if (error) {
      if (error.message.toLowerCase().includes("already registered")) {
        throw new Error("Email sudah terdaftar. Silakan masuk.");
      }
      throw new Error(error.message || "Gagal mendaftarkan akun.");
    }

    if (!data.user) {
      throw new Error("Pendaftaran gagal. Silakan coba lagi.");
    }

    if (!data.session) {
      return {
        status: "confirmation_required",
        email: data.user.email ?? input.email.trim(),
      };
    }

    const profile = await fetchProfileForAuthUser(
      data.user.id,
      data.user.email ?? input.email.trim(),
      input.fullName.trim()
    );

    return {
      status: "signed_in",
      user: profile,
    };
  }

  async signOut(): Promise<void> {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw new Error(error.message || "Gagal keluar dari akun.");
    }
  }

  subscribe(listener: (user: UserProfile | null) => void): () => void {
    const supabase = createSupabaseBrowserClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        listener(null);
        return;
      }

      const authUser = session.user;
      const metaName =
        typeof authUser.user_metadata?.full_name === "string"
          ? authUser.user_metadata.full_name
          : undefined;

      void fetchProfileForAuthUser(
        authUser.id,
        authUser.email ?? "",
        metaName
      )
        .then((profile) => listener(profile))
        .catch(() => listener(null));
    });

    return () => {
      subscription.unsubscribe();
    };
  }
}
