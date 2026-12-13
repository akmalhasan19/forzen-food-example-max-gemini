import { z } from "zod/v4";

export const ReceiveBatchSchema = z.object({
  productId: z.string().trim().min(1, "Produk wajib dipilih"),
  batchCode: z
    .string()
    .trim()
    .min(3, "Kode batch minimal 3 karakter")
    .max(60, "Kode batch maksimal 60 karakter"),
  quantityAvailable: z
    .number()
    .finite()
    .int("Jumlah unit harus bilangan bulat")
    .positive("Jumlah unit harus lebih dari 0"),
  expiresAt: z
    .string()
    .trim()
    .min(1, "Tanggal kedaluwarsa wajib diisi")
    .refine((val) => {
      const ms = new Date(val).getTime();
      return Number.isFinite(ms) && ms > Date.now();
    }, "Tanggal kedaluwarsa harus di masa depan"),
  storageTempC: z
    .number()
    .finite()
    .min(-40, "Suhu penyimpanan minimal -40°C")
    .max(30, "Suhu penyimpanan maksimal 30°C"),
  warehouseLocation: z
    .string()
    .trim()
    .min(2, "Lokasi rak gudang minimal 2 karakter")
    .max(60, "Lokasi rak maksimal 60 karakter"),
});

export type ReceiveBatchSchemaInput = z.infer<typeof ReceiveBatchSchema>;

export const AdjustBatchSchema = z.object({
  batchId: z.string().trim().min(1, "Batch wajib dipilih"),
  status: z.enum(["active", "quarantined", "written_off"]),
  quantityAvailable: z
    .number()
    .finite()
    .int("Jumlah stok harus bilangan bulat")
    .min(0, "Jumlah stok tidak boleh negatif")
    .optional(),
  reason: z
    .string()
    .trim()
    .min(3, "Alasan penyesuaian wajib diisi (minimal 3 karakter)")
    .max(300, "Alasan maksimal 300 karakter"),
});

export type AdjustBatchSchemaInput = z.infer<typeof AdjustBatchSchema>;
