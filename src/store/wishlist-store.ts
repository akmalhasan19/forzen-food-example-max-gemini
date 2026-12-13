import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface WishlistGuestState {
  productIds: string[];
  toggle: (productId: string) => boolean;
  has: (productId: string) => boolean;
  setIds: (ids: string[]) => void;
  clear: () => void;
}

export const useWishlistStore = create<WishlistGuestState>()(
  persist(
    (set, get) => ({
      productIds: [],

      toggle: (productId: string) => {
        const exists = get().productIds.includes(productId);
        const nextIds = exists
          ? get().productIds.filter((id) => id !== productId)
          : [...get().productIds, productId];
        set({ productIds: nextIds });
        return !exists;
      },

      has: (productId: string) => {
        return get().productIds.includes(productId);
      },

      setIds: (ids: string[]) => {
        set({ productIds: Array.from(new Set(ids)) });
      },

      clear: () => set({ productIds: [] }),
    }),
    {
      name: "frozen-wishlist-v1",
    }
  )
);
