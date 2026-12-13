import type { IAuthService, SignUpResult } from "@/services/interfaces/auth-service";
import type { UserProfile, UserRole } from "@/types/domain";
import { mutateMockDb, readMockDb } from "./mock-db";

export const MOCK_AUTH_STORAGE_KEY = "frozen-auth-v1";
export const MOCK_ROLE_COOKIE = "cf-mock-role";
const MOCK_PASSWORDS_STORAGE_KEY = "coldfresh-mock-passwords-v1";

const listeners = new Set<(user: UserProfile | null) => void>();
let memoryPasswords = new Map<string, string>();

export function syncMockRoleCookie(role: UserRole | null): void {
  if (typeof document === "undefined") return;
  if (role) {
    document.cookie = `${MOCK_ROLE_COOKIE}=${encodeURIComponent(role)}; path=/; max-age=604800; samesite=lax`;
  } else {
    document.cookie = `${MOCK_ROLE_COOKIE}=; path=/; max-age=0; samesite=lax`;
  }
}

function readStoredPersistedUser(): UserProfile | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(MOCK_AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      state?: { user?: UserProfile | null; isAuthenticated?: boolean };
    };
    if (parsed?.state?.isAuthenticated && parsed.state.user) {
      return parsed.state.user;
    }
    return null;
  } catch {
    return null;
  }
}

function getRegisteredPassword(email: string): string | undefined {
  const key = email.trim().toLowerCase();
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(MOCK_PASSWORDS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, string>;
        if (parsed[key]) return parsed[key];
      }
    } catch {
      // Ignore storage errors
    }
  }
  return memoryPasswords.get(key);
}

function saveRegisteredPassword(email: string, password: string): void {
  const key = email.trim().toLowerCase();
  memoryPasswords.set(key, password);
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(MOCK_PASSWORDS_STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as Record<string, string>) : {};
      parsed[key] = password;
      window.localStorage.setItem(
        MOCK_PASSWORDS_STORAGE_KEY,
        JSON.stringify(parsed)
      );
    } catch {
      // Ignore storage errors
    }
  }
}

function notifyListeners(user: UserProfile | null): void {
  for (const listener of listeners) {
    listener(user);
  }
}

export function resetMockAuthPasswords(): void {
  memoryPasswords = new Map<string, string>();
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(MOCK_PASSWORDS_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
}

export class MockAuthRepository implements IAuthService {
  async getSessionUser(): Promise<UserProfile | null> {
    const stored = readStoredPersistedUser();
    if (!stored) {
      syncMockRoleCookie(null);
      return null;
    }
    const db = readMockDb();
    const fresh = db.users.find((u) => u.id === stored.id) ?? stored;
    syncMockRoleCookie(fresh.role);
    return fresh;
  }

  async signIn(email: string, password: string): Promise<UserProfile> {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      throw new Error("Email dan kata sandi wajib diisi.");
    }

    const db = readMockDb();
    const matched = db.users.find(
      (u) => u.email.toLowerCase() === normalizedEmail
    );

    if (!matched) {
      throw new Error("Email atau kata sandi salah.");
    }

    const savedPassword = getRegisteredPassword(normalizedEmail);
    if (savedPassword !== undefined && savedPassword !== password) {
      throw new Error("Email atau kata sandi salah.");
    }

    syncMockRoleCookie(matched.role);
    notifyListeners(matched);
    return { ...matched };
  }

  async signUp(input: {
    fullName: string;
    email: string;
    password: string;
  }): Promise<SignUpResult> {
    const fullName = input.fullName.trim();
    const normalizedEmail = input.email.trim().toLowerCase();
    const password = input.password;

    if (fullName.length < 2) {
      throw new Error("Nama lengkap minimal 2 karakter.");
    }
    if (!normalizedEmail) {
      throw new Error("Email wajib diisi.");
    }
    if (password.length < 6) {
      throw new Error("Kata sandi minimal 6 karakter.");
    }

    const createdUser = mutateMockDb((db) => {
      const exists = db.users.some(
        (u) => u.email.toLowerCase() === normalizedEmail
      );
      if (exists) {
        throw new Error("Email sudah terdaftar. Silakan masuk.");
      }

      const newUser: UserProfile = {
        id: `user-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        email: normalizedEmail,
        fullName,
        role: "customer",
        phone: "",
      };
      db.users.push(newUser);
      return { ...newUser };
    });

    saveRegisteredPassword(normalizedEmail, password);
    syncMockRoleCookie(createdUser.role);
    notifyListeners(createdUser);

    return {
      status: "signed_in",
      user: createdUser,
    };
  }

  async signOut(): Promise<void> {
    syncMockRoleCookie(null);
    notifyListeners(null);
  }

  subscribe(listener: (user: UserProfile | null) => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }
}
