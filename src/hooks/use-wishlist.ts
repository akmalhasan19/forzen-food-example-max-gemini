"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useToggleWishlistMutation,
  useWishlistQuery,
} from "@/hooks/queries/use-account-queries";
import { getUserService } from "@/services/user.service";
import { useAuthStore } from "@/store/auth-store";
import { useWishlistStore } from "@/store/wishlist-store";

const EMPTY_WISHLIST_IDS: string[] = [];
const subscribeGuestWishlist = (onChange: () => void) =>
  useWishlistStore.subscribe(onChange);
const getGuestWishlistSnapshot = () => useWishlistStore.getState().productIds;
const getServerGuestWishlistSnapshot = () => EMPTY_WISHLIST_IDS;

export async function syncGuestWishlistOnLogin(
  profileId: string
): Promise<string[]> {
  const localIds = useWishlistStore.getState().productIds;
  if (localIds.length === 0) {
    return getUserService().listWishlistIds(profileId);
  }
  const merged = await getUserService().mergeWishlist(profileId, localIds);
  useWishlistStore.getState().clear();
  return merged;
}

export function useWishlist() {
  const queryClient = useQueryClient();
  const { user, isAuthenticated } = useAuthStore();
  const profileId = isAuthenticated && user ? user.id : undefined;

  const guestIds = useSyncExternalStore(
    subscribeGuestWishlist,
    getGuestWishlistSnapshot,
    getServerGuestWishlistSnapshot
  );
  const toggleGuest = useWishlistStore((s) => s.toggle);

  const wishlistQuery = useWishlistQuery(profileId);
  const toggleMutation = useToggleWishlistMutation(profileId);

  // Automatically merge guest wishlist items when a user logs in
  useEffect(() => {
    if (!profileId || guestIds.length === 0) return;
    let cancelled = false;
    syncGuestWishlistOnLogin(profileId).then((merged) => {
      if (!cancelled) {
        queryClient.setQueryData(["wishlist", profileId], merged);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [profileId, guestIds.length, queryClient]);

  const wishlistIds = profileId ? (wishlistQuery.data ?? []) : guestIds;

  const isWishlisted = (productId: string) => wishlistIds.includes(productId);

  const toggleWishlist = async (productId: string): Promise<boolean> => {
    if (profileId) {
      const result = await toggleMutation.mutateAsync(productId);
      return result.isWishlisted;
    }
    return toggleGuest(productId);
  };

  return {
    wishlistIds,
    isWishlisted,
    toggleWishlist,
    isLoading: profileId ? wishlistQuery.isLoading : false,
    isPending: toggleMutation.isPending,
  };
}
