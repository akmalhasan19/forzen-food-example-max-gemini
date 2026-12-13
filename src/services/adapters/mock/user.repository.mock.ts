import { SaveAddressSchema } from "@/lib/schemas/checkout";
import type {
  ContactMessageInput,
  IUserService,
  SaveAddressInput,
} from "@/services/interfaces/user-service";
import type { SavedAddress, SupportMessage, UserProfile } from "@/types/domain";
import { mutateMockDb, readMockDb } from "./mock-db";

export class MockUserRepository implements IUserService {
  async byEmail(email: string): Promise<UserProfile | null> {
    const db = readMockDb();
    return db.users.find((u) => u.email === email) ?? null;
  }

  async byId(id: string): Promise<UserProfile | null> {
    const db = readMockDb();
    return db.users.find((u) => u.id === id) ?? null;
  }

  async list(): Promise<UserProfile[]> {
    const db = readMockDb();
    return [...db.users];
  }

  async getProfile(profileId: string): Promise<UserProfile | null> {
    return this.byId(profileId);
  }

  async updateProfile(
    profileId: string,
    patch: { fullName?: string; phone?: string }
  ): Promise<UserProfile> {
    return mutateMockDb((db) => {
      const idx = db.users.findIndex((u) => u.id === profileId);
      if (idx === -1) {
        throw new Error("Profil pengguna tidak ditemukan.");
      }

      const current = db.users[idx];
      const nextFullName =
        patch.fullName !== undefined ? patch.fullName.trim() : current.fullName;
      const nextPhone =
        patch.phone !== undefined ? patch.phone.trim() : current.phone;

      if (nextFullName.length < 2) {
        throw new Error("Nama lengkap minimal 2 karakter.");
      }

      const updated: UserProfile = {
        ...current,
        fullName: nextFullName,
        phone: nextPhone,
      };
      db.users[idx] = updated;
      return { ...updated };
    });
  }

  async listAddresses(profileId: string): Promise<SavedAddress[]> {
    const db = readMockDb();
    return db.addresses
      .filter((a) => a.profileId === profileId)
      .sort((a, b) => {
        if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1;
        return (
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      })
      .map((a) => ({ ...a }));
  }

  async saveAddress(
    profileId: string,
    input: SaveAddressInput
  ): Promise<SavedAddress> {
    const parsed = SaveAddressSchema.parse(input);

    return mutateMockDb((db) => {
      const userAddresses = db.addresses.filter(
        (a) => a.profileId === profileId
      );
      const nowIso = new Date().toISOString();

      if (parsed.id) {
        const existingIndex = db.addresses.findIndex(
          (a) => a.id === parsed.id && a.profileId === profileId
        );
        if (existingIndex === -1) {
          throw new Error("Alamat tidak ditemukan.");
        }

        const existing = db.addresses[existingIndex];
        const wantsDefault =
          parsed.isDefault !== undefined ? parsed.isDefault : existing.isDefault;

        if (wantsDefault) {
          for (const addr of db.addresses) {
            if (addr.profileId === profileId && addr.id !== existing.id) {
              addr.isDefault = false;
            }
          }
        }

        const updated: SavedAddress = {
          ...existing,
          label: parsed.label,
          fullName: parsed.fullName,
          phone: parsed.phone,
          street: parsed.street,
          city: parsed.city,
          state: parsed.state,
          zip: parsed.zip,
          lat: parsed.lat,
          lng: parsed.lng,
          isDefault: wantsDefault,
        };
        db.addresses[existingIndex] = updated;
        return { ...updated };
      }

      const shouldBeDefault =
        Boolean(parsed.isDefault) || userAddresses.length === 0;

      if (shouldBeDefault) {
        for (const addr of db.addresses) {
          if (addr.profileId === profileId) {
            addr.isDefault = false;
          }
        }
      }

      const created: SavedAddress = {
        id: `addr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        profileId,
        label: parsed.label,
        fullName: parsed.fullName,
        phone: parsed.phone,
        street: parsed.street,
        city: parsed.city,
        state: parsed.state,
        zip: parsed.zip,
        lat: parsed.lat,
        lng: parsed.lng,
        isDefault: shouldBeDefault,
        createdAt: nowIso,
      };
      db.addresses.push(created);
      return { ...created };
    });
  }

  async deleteAddress(profileId: string, addressId: string): Promise<void> {
    mutateMockDb((db) => {
      const targetIndex = db.addresses.findIndex(
        (a) => a.id === addressId && a.profileId === profileId
      );
      if (targetIndex === -1) return;

      const wasDefault = db.addresses[targetIndex].isDefault;
      db.addresses.splice(targetIndex, 1);

      if (wasDefault) {
        const remaining = db.addresses.filter((a) => a.profileId === profileId);
        if (remaining.length > 0) {
          remaining[0].isDefault = true;
        }
      }
    });
  }

  async setDefaultAddress(profileId: string, addressId: string): Promise<void> {
    mutateMockDb((db) => {
      const target = db.addresses.find(
        (a) => a.id === addressId && a.profileId === profileId
      );
      if (!target) {
        throw new Error("Alamat tidak ditemukan.");
      }

      for (const addr of db.addresses) {
        if (addr.profileId === profileId) {
          addr.isDefault = addr.id === addressId;
        }
      }
    });
  }

  async listWishlistIds(profileId: string): Promise<string[]> {
    const db = readMockDb();
    return [...(db.wishlists[profileId] ?? [])];
  }

  async toggleWishlist(
    profileId: string,
    productId: string
  ): Promise<{ isWishlisted: boolean }> {
    return mutateMockDb((db) => {
      const current = db.wishlists[profileId] ?? [];
      const exists = current.includes(productId);
      if (exists) {
        db.wishlists[profileId] = current.filter((id) => id !== productId);
        return { isWishlisted: false };
      }
      db.wishlists[profileId] = [...current, productId];
      return { isWishlisted: true };
    });
  }

  async mergeWishlist(
    profileId: string,
    productIds: string[]
  ): Promise<string[]> {
    return mutateMockDb((db) => {
      const current = db.wishlists[profileId] ?? [];
      const merged = Array.from(new Set([...current, ...productIds])).filter(
        (id) => Boolean(id)
      );
      db.wishlists[profileId] = merged;
      return [...merged];
    });
  }

  async submitMessage(input: ContactMessageInput): Promise<SupportMessage> {
    return mutateMockDb((db) => {
      const created: SupportMessage = {
        id: `msg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        profileId: input.profileId ?? null,
        name: input.name.trim(),
        email: input.email.trim(),
        subject: input.subject.trim() || "other",
        message: input.message.trim(),
        status: "open",
        createdAt: new Date().toISOString(),
      };
      db.messages.push(created);
      return { ...created };
    });
  }

  async listMessages(profileId: string): Promise<SupportMessage[]> {
    const db = readMockDb();
    return db.messages
      .filter((m) => m.profileId === profileId)
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
      .map((m) => ({ ...m }));
  }
}
