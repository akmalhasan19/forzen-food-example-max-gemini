import { beforeEach, describe, expect, it } from "vitest";
import {
  MockAuthRepository,
  resetMockAuthPasswords,
} from "./auth.repository.mock";
import { resetMockDb } from "./mock-db";

describe("MockAuthRepository", () => {
  beforeEach(() => {
    resetMockDb();
    resetMockAuthPasswords();
    document.cookie = "cf-mock-role=; path=/; max-age=0";
  });

  it("signs in existing demo user and sets cf-mock-role cookie", async () => {
    const auth = new MockAuthRepository();
    const user = await auth.signIn("admin@frozenfresh.com", "any-pass");

    expect(user.role).toBe("admin");
    expect(document.cookie).toContain("cf-mock-role=admin");
  });

  it("registers new customer, enforces password on re-login, and clears cookie on signOut", async () => {
    const auth = new MockAuthRepository();
    const res = await auth.signUp({
      fullName: "Budi Santoso",
      email: "budi@contoh.com",
      password: "secret123",
    });

    expect(res.status).toBe("signed_in");
    if (res.status === "signed_in") {
      expect(res.user.role).toBe("customer");
    }
    expect(document.cookie).toContain("cf-mock-role=customer");

    await auth.signOut();
    expect(document.cookie).not.toContain("cf-mock-role=customer");

    await expect(
      auth.signIn("budi@contoh.com", "wrong-pass")
    ).rejects.toThrow(/Email atau kata sandi salah/);

    const loggedBack = await auth.signIn("budi@contoh.com", "secret123");
    expect(loggedBack.email).toBe("budi@contoh.com");
  });
});
