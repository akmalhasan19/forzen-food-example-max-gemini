import type {
  ContactMessageInput,
  IUserService,
  SaveAddressInput,
} from "@/services/interfaces/user-service";
import type { SavedAddress, SupportMessage, UserProfile } from "@/types/domain";
import { ApiHttpError, apiFetch } from "./http-client";

export class SupabaseUserRepository implements IUserService {
  async byEmail(email: string): Promise<UserProfile | null> {
    const profile = await this.getProfile();
    if (profile && profile.email.toLowerCase() === email.trim().toLowerCase()) {
      return profile;
    }
    return null;
  }

  async byId(id: string): Promise<UserProfile | null> {
    const profile = await this.getProfile();
    if (profile && (!id || profile.id === id)) {
      return profile;
    }
    return null;
  }

  async list(): Promise<UserProfile[]> {
    const profile = await this.getProfile();
    return profile ? [profile] : [];
  }

  async getProfile(): Promise<UserProfile | null> {
    try {
      return await apiFetch<UserProfile>("/api/account/profile");
    } catch (err) {
      if (err instanceof ApiHttpError && err.status === 401) {
        return null;
      }
      throw err;
    }
  }

  async updateProfile(
    _profileId: string,
    patch: { fullName?: string; phone?: string }
  ): Promise<UserProfile> {
    void _profileId;
    return apiFetch<UserProfile>("/api/account/profile", {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
  }

  async listAddresses(): Promise<SavedAddress[]> {
    return apiFetch<SavedAddress[]>("/api/account/addresses");
  }

  async saveAddress(
    _profileId: string,
    input: SaveAddressInput
  ): Promise<SavedAddress> {
    void _profileId;
    return apiFetch<SavedAddress>("/api/account/addresses", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  async deleteAddress(_profileId: string, addressId: string): Promise<void> {
    void _profileId;
    await apiFetch<{ deleted: boolean }>(
      `/api/account/addresses/${encodeURIComponent(addressId)}`,
      { method: "DELETE" }
    );
  }

  async setDefaultAddress(
    _profileId: string,
    addressId: string
  ): Promise<void> {
    void _profileId;
    await apiFetch<SavedAddress>(
      `/api/account/addresses/${encodeURIComponent(addressId)}`,
      {
        method: "PATCH",
        body: JSON.stringify({ isDefault: true }),
      }
    );
  }

  async listWishlistIds(): Promise<string[]> {
    return apiFetch<string[]>("/api/account/wishlist");
  }

  async toggleWishlist(
    _profileId: string,
    productId: string
  ): Promise<{ isWishlisted: boolean }> {
    void _profileId;
    return apiFetch<{ isWishlisted: boolean }>("/api/account/wishlist", {
      method: "POST",
      body: JSON.stringify({ productId }),
    });
  }

  async mergeWishlist(
    _profileId: string,
    productIds: string[]
  ): Promise<string[]> {
    void _profileId;
    return apiFetch<string[]>("/api/account/wishlist/merge", {
      method: "POST",
      body: JSON.stringify({ productIds }),
    });
  }

  async submitMessage(input: ContactMessageInput): Promise<SupportMessage> {
    return apiFetch<SupportMessage>("/api/contact", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  async listMessages(): Promise<SupportMessage[]> {
    return apiFetch<SupportMessage[]>("/api/account/messages");
  }
}
