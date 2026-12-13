import { describe, expect, it } from "vitest";
import { DeliveryAddressSchema, SaveAddressSchema } from "./checkout";

describe("DeliveryAddressSchema (Indonesian Validation)", () => {
  const validAddress = {
    fullName: "Sari Wulandari",
    phone: "081234567890",
    street: "Jl. Sudirman No. 123",
    city: "Jakarta Selatan",
    state: "DKI Jakarta",
    zip: "12190",
    lat: -6.2088,
    lng: 106.8456,
  };

  it("accepts valid Indonesian phone formats (08xx, +628xx, 628xx) and 5-digit ZIP", () => {
    expect(DeliveryAddressSchema.safeParse(validAddress).success).toBe(true);
    expect(
      DeliveryAddressSchema.safeParse({
        ...validAddress,
        phone: "+6281234567890",
      }).success
    ).toBe(true);
    expect(
      DeliveryAddressSchema.safeParse({
        ...validAddress,
        phone: "6281398765432",
      }).success
    ).toBe(true);
  });

  it("rejects US phone and US ZIP+4 format with Indonesian messages", () => {
    const result = DeliveryAddressSchema.safeParse({
      ...validAddress,
      phone: "+1-555-0100",
      zip: "10001-1234",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((i) => i.message);
      expect(messages.some((m) => m.includes("Nomor HP"))).toBe(true);
      expect(messages.some((m) => m.includes("Kode pos"))).toBe(true);
    }
  });

  it("requires finite lat and lng coordinates", () => {
    const missingCoords = DeliveryAddressSchema.safeParse({
      fullName: validAddress.fullName,
      phone: validAddress.phone,
      street: validAddress.street,
      city: validAddress.city,
      state: validAddress.state,
      zip: validAddress.zip,
    });
    expect(missingCoords.success).toBe(false);

    const nanCoords = DeliveryAddressSchema.safeParse({
      ...validAddress,
      lat: Number.NaN,
    });
    expect(nanCoords.success).toBe(false);
  });

  it("validates SaveAddressSchema with label", () => {
    const res = SaveAddressSchema.safeParse({
      ...validAddress,
      label: "Kantor",
      isDefault: true,
    });
    expect(res.success).toBe(true);
  });
});
