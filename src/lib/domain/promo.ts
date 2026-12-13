export interface PromoDefinition {
  code: string;
  label: string;
  description: string;
  percentOff: number;
  /** Maximum discount in codebase cents (1 cent = Rp 100). */
  maxDiscountCents: number;
  minSubtotalCents: number;
}

export const PROMO_CODES: Record<string, PromoDefinition> = {
  FRESH20: {
    code: "FRESH20",
    label: "Diskon 20% Pembelian Pertama",
    description: "Potongan 20% hingga Rp 150.000 untuk pesanan pertama Anda.",
    percentOff: 20,
    maxDiscountCents: 1500, // Rp 150.000
    minSubtotalCents: 0,
  },
  SEGAR10: {
    code: "SEGAR10",
    label: "Diskon 10% Produk Segar",
    description: "Potongan 10% hingga Rp 75.000 untuk seluruh produk.",
    percentOff: 10,
    maxDiscountCents: 750, // Rp 75.000
    minSubtotalCents: 0,
  },
};

export interface PromoEvaluation {
  valid: boolean;
  code: string | null;
  label?: string;
  percentOff: number;
  discountCents: number;
  error?: string;
}

export function normalizePromoCode(code?: string | null): string | null {
  if (!code) return null;
  const trimmed = code.trim().toUpperCase();
  return trimmed.length > 0 ? trimmed : null;
}

export function evaluatePromoCode(
  rawCode: string | null | undefined,
  subtotalCents: number
): PromoEvaluation {
  const code = normalizePromoCode(rawCode);
  if (!code) {
    return { valid: false, code: null, percentOff: 0, discountCents: 0 };
  }

  const promo = PROMO_CODES[code];
  if (!promo) {
    return {
      valid: false,
      code,
      percentOff: 0,
      discountCents: 0,
      error: `Kode promo "${code}" tidak ditemukan atau sudah kedaluwarsa.`,
    };
  }

  if (subtotalCents < promo.minSubtotalCents) {
    return {
      valid: false,
      code: promo.code,
      label: promo.label,
      percentOff: promo.percentOff,
      discountCents: 0,
      error: "Minimum belanja belum terpenuhi untuk voucher ini.",
    };
  }

  const rawDiscount = Math.round((subtotalCents * promo.percentOff) / 100);
  const discountCents = Math.min(rawDiscount, promo.maxDiscountCents, subtotalCents);

  return {
    valid: true,
    code: promo.code,
    label: promo.label,
    percentOff: promo.percentOff,
    discountCents,
  };
}
