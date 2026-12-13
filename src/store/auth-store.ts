import { create } from "zustand";
import { persist } from "zustand/middleware";
import { isSupabaseMode } from "@/lib/supabase/config";
import {
  MOCK_AUTH_STORAGE_KEY,
  syncMockRoleCookie,
} from "@/services/adapters/mock/auth.repository.mock";
import { readMockDb } from "@/services/adapters/mock/mock-db";
import { getAuthService } from "@/services/auth.service";
import { useCheckoutStore } from "@/store/checkout-store";
import type { AuthState, UserProfile, UserRole } from "@/types/domain";

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      isHydrated: !isSupabaseMode(),

      setUser: (user: UserProfile | null) => {
        if (!isSupabaseMode()) {
          syncMockRoleCookie(user?.role ?? null);
        }
        set({
          user,
          isAuthenticated: Boolean(user),
          isHydrated: true,
        });
      },

      login: (email: string) => {
        if (isSupabaseMode()) {
          return;
        }
        const normalized = email.trim().toLowerCase();
        const db = readMockDb();
        const user = db.users.find(
          (u) => u.email.toLowerCase() === normalized
        );
        if (user) {
          syncMockRoleCookie(user.role);
          set({ user, isAuthenticated: true, isHydrated: true });
        }
      },

      logout: () => {
        if (!isSupabaseMode()) {
          syncMockRoleCookie(null);
        }
        useCheckoutStore.getState().reset();
        set({ user: null, isAuthenticated: false, isHydrated: true });
        void getAuthService()
          .signOut()
          .catch(() => {});
      },

      switchRole: (role: UserRole) => {
        if (isSupabaseMode()) {
          return;
        }
        set((state) => {
          if (!state.user) return state;
          const db = readMockDb();
          const matchedUser = db.users.find((u) => u.role === role);
          if (matchedUser) {
            syncMockRoleCookie(matchedUser.role);
            return {
              user: matchedUser,
              isAuthenticated: true,
              isHydrated: true,
            };
          }
          syncMockRoleCookie(role);
          return {
            user: { ...state.user, role } as UserProfile,
            isHydrated: true,
          };
        });
      },
    }),
    {
      name: MOCK_AUTH_STORAGE_KEY,
      partialize: (state) =>
        isSupabaseMode()
          ? {}
          : {
              user: state.user,
              isAuthenticated: state.isAuthenticated,
            },
    }
  )
);
