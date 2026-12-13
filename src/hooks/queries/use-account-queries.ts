"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SaveAddressInput } from "@/services/interfaces/user-service";
import { getUserService } from "@/services/user.service";
import { useAuthStore } from "@/store/auth-store";

export function useProfileQuery(profileId?: string) {
  return useQuery({
    queryKey: ["account", "profile", profileId],
    queryFn: () => getUserService().getProfile(profileId!),
    enabled: Boolean(profileId),
    staleTime: 30_000,
  });
}

export function useUpdateProfileMutation(profileId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (patch: { fullName?: string; phone?: string }) => {
      if (!profileId) {
        throw new Error("Pengguna belum masuk.");
      }
      return getUserService().updateProfile(profileId, patch);
    },
    onSuccess: (updated) => {
      useAuthStore.setState((state) =>
        state.user && state.user.id === updated.id ? { user: updated } : state
      );
      queryClient.invalidateQueries({
        queryKey: ["account", "profile", updated.id],
      });
    },
  });
}

export function useAddressesQuery(profileId?: string) {
  return useQuery({
    queryKey: ["account", "addresses", profileId],
    queryFn: () => getUserService().listAddresses(profileId!),
    enabled: Boolean(profileId),
    staleTime: 30_000,
  });
}

export function useSaveAddressMutation(profileId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SaveAddressInput) => {
      if (!profileId) {
        throw new Error("Masuk terlebih dahulu untuk menyimpan alamat.");
      }
      return getUserService().saveAddress(profileId, input);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["account", "addresses", profileId],
      });
    },
  });
}

export function useDeleteAddressMutation(profileId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (addressId: string) => {
      if (!profileId) {
        throw new Error("Masuk terlebih dahulu untuk menghapus alamat.");
      }
      return getUserService().deleteAddress(profileId, addressId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["account", "addresses", profileId],
      });
    },
  });
}

export function useSetDefaultAddressMutation(profileId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (addressId: string) => {
      if (!profileId) {
        throw new Error("Masuk terlebih dahulu untuk mengubah alamat utama.");
      }
      return getUserService().setDefaultAddress(profileId, addressId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["account", "addresses", profileId],
      });
    },
  });
}

export function useWishlistQuery(profileId?: string) {
  return useQuery({
    queryKey: ["wishlist", profileId],
    queryFn: () => getUserService().listWishlistIds(profileId!),
    enabled: Boolean(profileId),
    staleTime: 30_000,
  });
}

export function useToggleWishlistMutation(profileId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (productId: string) => {
      if (!profileId) {
        throw new Error("Masuk terlebih dahulu untuk mengubah wishlist.");
      }
      return getUserService().toggleWishlist(profileId, productId);
    },
    onMutate: async (productId) => {
      if (!profileId) return { previous: undefined };
      const queryKey = ["wishlist", profileId];
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<string[]>(queryKey);
      queryClient.setQueryData<string[]>(queryKey, (old = []) =>
        old.includes(productId)
          ? old.filter((id) => id !== productId)
          : [...old, productId]
      );
      return { previous };
    },
    onError: (_err, _productId, context) => {
      if (profileId && context?.previous !== undefined) {
        queryClient.setQueryData(["wishlist", profileId], context.previous);
      }
    },
    onSettled: () => {
      if (profileId) {
        queryClient.invalidateQueries({ queryKey: ["wishlist", profileId] });
      }
    },
  });
}

export function useSupportMessagesQuery(profileId?: string) {
  return useQuery({
    queryKey: ["account", "messages", profileId],
    queryFn: () => getUserService().listMessages(profileId!),
    enabled: Boolean(profileId),
    staleTime: 30_000,
  });
}
