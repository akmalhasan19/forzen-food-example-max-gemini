export type DataSourceMode = "mock" | "supabase";

export function getDataSource(): DataSourceMode {
  return process.env.NEXT_PUBLIC_DATA_SOURCE === "supabase"
    ? "supabase"
    : "mock";
}

export function isSupabaseMode(): boolean {
  return getDataSource() === "supabase";
}

export interface SupabasePublicConfig {
  url: string;
  publishableKey: string;
}

export interface SupabaseAdminConfig extends SupabasePublicConfig {
  secretKey: string;
}

export function getSupabasePublicConfig(): SupabasePublicConfig {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ?? "";

  if (!url || !publishableKey) {
    throw new Error(
      "Konfigurasi Supabase belum lengkap: NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY wajib diisi saat NEXT_PUBLIC_DATA_SOURCE=supabase."
    );
  }

  return { url, publishableKey };
}

export function getSupabaseAdminConfig(): SupabaseAdminConfig {
  const { url, publishableKey } = getSupabasePublicConfig();
  const secretKey = process.env.SUPABASE_SECRET_KEY?.trim() ?? "";

  if (!secretKey) {
    throw new Error(
      "Konfigurasi server Supabase belum lengkap: SUPABASE_SECRET_KEY wajib diisi di environment server."
    );
  }

  return { url, publishableKey, secretKey };
}

export function assertSupabaseConfigIfActive(): void {
  if (isSupabaseMode()) {
    getSupabasePublicConfig();
  }
}
