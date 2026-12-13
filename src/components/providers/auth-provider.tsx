"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { syncGuestWishlistOnLogin } from "@/hooks/use-wishlist";
import { getAuthService } from "@/services/auth.service";
import { useAuthStore } from "@/store/auth-store";
import { useCheckoutStore } from "@/store/checkout-store";
import type { UserProfile } from "@/types/domain";

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const lastUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    const authService = getAuthService();

    const applyUserSession = (nextUser: UserProfile | null) => {
      if (!active) return;

      const setUser = useAuthStore.getState().setUser;
      setUser?.(nextUser);

      if (nextUser) {
        if (lastUserIdRef.current !== nextUser.id) {
          lastUserIdRef.current = nextUser.id;
          void syncGuestWishlistOnLogin(nextUser.id)
            .then(() => {
              queryClient.invalidateQueries({
                queryKey: ["wishlist", nextUser.id],
              });
            })
            .catch(() => {});
          queryClient.invalidateQueries({ queryKey: ["orders"] });
          queryClient.invalidateQueries({ queryKey: ["account"] });
        }
      } else if (lastUserIdRef.current !== null) {
        lastUserIdRef.current = null;
        useCheckoutStore.getState().reset();
        queryClient.removeQueries({ queryKey: ["orders"] });
        queryClient.removeQueries({ queryKey: ["order"] });
        queryClient.removeQueries({ queryKey: ["account"] });
        queryClient.removeQueries({ queryKey: ["wishlist"] });
        queryClient.removeQueries({ queryKey: ["admin"] });
      }
    };

    void authService
      .getSessionUser()
      .then((user) => {
        applyUserSession(user);
      })
      .catch(() => {
        if (active) {
          useAuthStore.getState().setUser?.(null);
        }
      });

    const unsubscribe = authService.subscribe((nextUser) => {
      applyUserSession(nextUser);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [queryClient]);

  return <>{children}</>;
}
