import { afterEach, describe, expect, it } from "vitest";
import {
  assertSupabaseConfigIfActive,
  getDataSource,
  getSupabaseAdminConfig,
  getSupabasePublicConfig,
  isSupabaseMode,
} from "./config";

describe("Supabase config & fail-fast validator", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("defaults to mock mode when NEXT_PUBLIC_DATA_SOURCE is unset or mock", () => {
    delete process.env.NEXT_PUBLIC_DATA_SOURCE;
    expect(getDataSource()).toBe("mock");
    expect(isSupabaseMode()).toBe(false);
    expect(() => assertSupabaseConfigIfActive()).not.toThrow();

    process.env.NEXT_PUBLIC_DATA_SOURCE = "mock";
    expect(getDataSource()).toBe("mock");
  });

  it("fails fast in supabase mode when public env vars are missing", () => {
    process.env.NEXT_PUBLIC_DATA_SOURCE = "supabase";
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    expect(isSupabaseMode()).toBe(true);
    expect(() => assertSupabaseConfigIfActive()).toThrow(
      /NEXT_PUBLIC_SUPABASE_URL/
    );
  });

  it("returns public and admin configs when all required env vars are set", () => {
    process.env.NEXT_PUBLIC_DATA_SOURCE = "supabase";
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_123";
    process.env.SUPABASE_SECRET_KEY = "sb_secret_456";

    expect(getSupabasePublicConfig()).toEqual({
      url: "https://example.supabase.co",
      publishableKey: "sb_publishable_123",
    });
    expect(getSupabaseAdminConfig()).toEqual({
      url: "https://example.supabase.co",
      publishableKey: "sb_publishable_123",
      secretKey: "sb_secret_456",
    });
  });

  it("throws when SUPABASE_SECRET_KEY is missing on server admin config", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_123";
    delete process.env.SUPABASE_SECRET_KEY;

    expect(() => getSupabaseAdminConfig()).toThrow(/SUPABASE_SECRET_KEY/);
  });
});
