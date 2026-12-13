import type { SavedAddress, SupportMessage, UserProfile } from "@/types/domain";

export interface SaveAddressInput {
  id?: string;
  label: string;
  fullName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  lat: number;
  lng: number;
  isDefault?: boolean;
}

export interface ContactMessageInput {
  profileId?: string | null;
  name: string;
  email: string;
  subject: string;
  message: string;
}

export interface IUserService {
  byEmail(email: string): Promise<UserProfile | null>;
  byId(id: string): Promise<UserProfile | null>;
  list(): Promise<UserProfile[]>;
  getProfile(profileId: string): Promise<UserProfile | null>;
  updateProfile(
    profileId: string,
    patch: { fullName?: string; phone?: string }
  ): Promise<UserProfile>;
  // Saved Addresses
  listAddresses(profileId: string): Promise<SavedAddress[]>;
  saveAddress(profileId: string, input: SaveAddressInput): Promise<SavedAddress>;
  deleteAddress(profileId: string, addressId: string): Promise<void>;
  setDefaultAddress(profileId: string, addressId: string): Promise<void>;
  // Wishlist
  listWishlistIds(profileId: string): Promise<string[]>;
  toggleWishlist(
    profileId: string,
    productId: string
  ): Promise<{ isWishlisted: boolean }>;
  mergeWishlist(profileId: string, productIds: string[]): Promise<string[]>;
  // Support Messages (Contact Form)
  submitMessage(input: ContactMessageInput): Promise<SupportMessage>;
  listMessages(profileId: string): Promise<SupportMessage[]>;
}
