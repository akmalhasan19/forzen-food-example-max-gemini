import { z } from "zod/v4";

export const INDONESIAN_PHONE_REGEX = /^(?:\+62|62|0)8[1-9][0-9]{6,11}$/;
export const INDONESIAN_ZIP_REGEX = /^\d{5}$/;

export const DeliveryAddressSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Nama lengkap minimal 2 karakter"),
  phone: z
    .string()
    .trim()
    .regex(
      INDONESIAN_PHONE_REGEX,
      "Nomor HP harus format Indonesia yang valid (mis. 081234567890 atau +6281234567890)"
    ),
  street: z
    .string()
    .trim()
    .min(3, "Alamat jalan wajib diisi (minimal 3 karakter)"),
  city: z
    .string()
    .trim()
    .min(2, "Kota/Kabupaten wajib diisi"),
  state: z
    .string()
    .trim()
    .min(2, "Provinsi wajib diisi"),
  zip: z
    .string()
    .trim()
    .regex(INDONESIAN_ZIP_REGEX, "Kode pos harus terdiri dari 5 digit angka"),
  lat: z
    .number("Pilih titik lokasi pengiriman pada peta")
    .finite("Koordinat lintang lokasi tidak valid"),
  lng: z
    .number("Pilih titik lokasi pengiriman pada peta")
    .finite("Koordinat bujur lokasi tidak valid"),
});

export const SaveAddressSchema = DeliveryAddressSchema.extend({
  id: z.string().optional(),
  label: z
    .string()
    .trim()
    .min(1, "Label alamat wajib diisi")
    .max(40, "Label alamat maksimal 40 karakter"),
  isDefault: z.boolean().optional(),
});

export const CheckoutSchema = z.object({
  shippingMethod: z.enum(["standard", "express", "priority_cold"]),
  paymentMethod: z
    .enum([
      "bca_va",
      "mandiri_va",
      "bni_va",
      "bri_va",
      "gopay",
      "qris",
      "credit_card",
    ])
    .optional(),
  deliverySlotId: z.string().min(1, "Jadwal pengiriman wajib dipilih"),
  deliveryAddress: DeliveryAddressSchema,
});

export type DeliveryAddressInput = z.infer<typeof DeliveryAddressSchema>;
export type SaveAddressInput = z.infer<typeof SaveAddressSchema>;
export type CheckoutInput = z.infer<typeof CheckoutSchema>;
