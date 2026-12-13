import "server-only";

import { cookies } from "next/headers";
import { isSupabaseMode } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { MOCK_ROLE_COOKIE } from "@/services/adapters/mock/auth.repository.mock";
import { readMockDb } from "@/services/adapters/mock/mock-db";
import type { UserProfile } from "@/types/domain";

export class AuthGuardError extends Error {
  readonly status: 401 | 403;
  readonly code: "UNAUTHORIZED" | "FORBIDDEN";

  constructor(
    status: 401 | 403,
    code: "UNAUTHORIZED" | "FORBIDDEN",
    message: string
  ) {
    super(message);
    this.name = "AuthGuardError";
    this.status = status;
    this.code = code;
  }
}

export async function getVerifiedServerUser(): Promise<UserProfile | null> {
  if (!isSupabaseMode()) {
    try {
      const cookieStore = await cookies();
      const role = cookieStore.get(MOCK_ROLE_COOKIE)?.value;
      if (!role) return null;
      const db = readMockDb();
      const matched = db.users.find((u) => u.role === role);
      return matched ? { ...matched } : null;
    } catch {
      return null;
    }
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, email, full_name, role, phone, avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  if (profile) {
    return {
      id: profile.id,
      email: profile.email,
      fullName: profile.full_name,
      role: profile.role,
      phone: profile.phone,
      avatarUrl: profile.avatar_url ?? undefined,
    };
  }

  const metaName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : undefined;

  return {
    id: user.id,
    email: user.email ?? "",
    fullName: metaName || user.email?.split("@")[0] || "Pelanggan",
    role: "customer",
    phone: "",
  };
}

export async function requireAuth(): Promise<UserProfile> {
  const user = await getVerifiedServerUser();
  if (!user) {
    throw new AuthGuardError(
      401,
      "UNAUTHORIZED",
      "Anda harus masuk terlebih dahulu."
    );
  }
  return user;
}

export async function requireAdmin(): Promise<UserProfile> {
  const user = await requireAuth();
  if (user.role !== "admin") {
    throw new AuthGuardError(
      403,
      "FORBIDDEN",
      "Akses ditolak: hanya admin yang diizinkan."
    );
  }
  return user;
}
