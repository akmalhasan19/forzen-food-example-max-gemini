import type { PaymentInstructions, PaymentMethod } from "@/types/domain";

export function buildPaymentInstructions(
  orderId: string,
  method: PaymentMethod,
  phone: string,
  now: Date = new Date()
): PaymentInstructions {
  const expiresAt = new Date(now.getTime() + 24 * 3_600_000).toISOString();
  const phoneDigits = phone.replace(/\D/g, "") || "081200000000";

  switch (method) {
    case "bca_va":
    case "mandiri_va":
    case "bni_va":
    case "bri_va": {
      const bankNames: Record<
        "bca_va" | "mandiri_va" | "bni_va" | "bri_va",
        string
      > = {
        bca_va: "BCA",
        mandiri_va: "Mandiri",
        bni_va: "BNI",
        bri_va: "BRI",
      };
      const bankName = bankNames[method];
      const accountNumber = `8801${phoneDigits.slice(-10).padStart(10, "0")}`;
      return {
        method,
        type: "va",
        bankName,
        accountNumber,
        expiresAt,
        instructions: [
          `Buka aplikasi mobile banking atau ATM ${bankName}.`,
          `Pilih menu Transfer ke Virtual Account ${bankName}.`,
          `Masukkan nomor Virtual Account ${accountNumber} dan pastikan nominal sesuai total tagihan.`,
        ],
      };
    }
    case "qris":
      return {
        method,
        type: "qris",
        qrPayload: `COLD-FRESH-QRIS-${orderId.toUpperCase()}`,
        expiresAt,
        instructions: [
          "Buka aplikasi e-wallet atau mobile banking yang mendukung QRIS.",
          "Pindai kode QR yang tersedia pada halaman ini.",
          "Periksa nominal tagihan ColdFresh dan selesaikan pembayaran.",
        ],
      };
    case "gopay":
      return {
        method,
        type: "ewallet",
        referenceCode: `GP-${orderId.slice(-8).toUpperCase()}`,
        expiresAt,
        instructions: [
          "Buka aplikasi Gojek atau klik tombol konfirmasi pembayaran.",
          "Periksa rincian tagihan ColdFresh dan konfirmasi dengan PIN GoPay.",
        ],
      };
    case "credit_card":
      return {
        method,
        type: "card",
        referenceCode: `CC-${orderId.slice(-8).toUpperCase()}`,
        expiresAt,
        instructions: [
          "Verifikasi otorisasi kartu kredit Visa/Mastercard/JCB Anda.",
          "Selesaikan autentikasi 3DS / konfirmasi pembayaran di panel berikut.",
        ],
      };
  }
}
