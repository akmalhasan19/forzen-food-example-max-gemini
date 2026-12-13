import {
  SHIPPING_RATES,
  PACKAGING_INSULATION_BONUS_MINUTES,
} from "@/lib/constants/shipping";
import type { ShippingMethod, TemperatureRequirement } from "@/types/domain";

export interface ColdChainEvalItem {
  unitWeightGrams: number;
  qty: number;
  temperatureRequirement: TemperatureRequirement;
}

export interface ColdChainStatusInfo {
  label: string;
  variant: "safe" | "warning" | "critical";
}

export interface ColdChainEvaluation {
  shippingCents: number;
  transitMinutes: number;
  safetyMarginMinutes: number;
  status: ColdChainStatusInfo;
  isAllowed: boolean;
  blockReason?: string;
}

const RISK_PENALTY: Record<TemperatureRequirement, number> = {
  frozen: 60,
  chilled: 30,
  ambient: 0,
};

/**
 * Calculate shipping cost using weight-based + distance-based formula:
 * base + (weightGrams / 500 rounded up * perHalfKgRate) + coldPackagingFee + (distanceKm * perKmRate)
 */
export function calculateShippingCents(
  weightGrams: number,
  method: ShippingMethod,
  distanceKm: number = 0
): number {
  const rate = SHIPPING_RATES[method];
  const halfKgUnits = Math.ceil(Math.max(0, weightGrams) / 500);
  const distanceSurcharge = Math.ceil(Math.max(0, distanceKm)) * rate.perKmCents;
  return (
    rate.baseCents +
    halfKgUnits * rate.perHalfKgCents +
    rate.coldPackagingCents +
    distanceSurcharge
  );
}

/**
 * Estimate safety margin minutes based on shipping method, product temperature, and transit time:
 * thermalHoldMinutes - transitMinutes + PACKAGING_INSULATION_BONUS_MINUTES - riskPenalty[temperature]
 */
export function estimateMeltingMinutes(
  method: ShippingMethod,
  temperature: TemperatureRequirement,
  transitMinutes: number = SHIPPING_RATES[method].baseDispatchMin
): number {
  const rate = SHIPPING_RATES[method];
  const estimate =
    rate.thermalHoldMinutes -
    transitMinutes +
    PACKAGING_INSULATION_BONUS_MINUTES -
    RISK_PENALTY[temperature];

  return Math.max(0, estimate);
}

/**
 * Get a human-readable cold-chain status
 */
export function coldChainStatus(meltingMinutes: number): ColdChainStatusInfo {
  if (meltingMinutes > 120) return { label: "Aman", variant: "safe" };
  if (meltingMinutes > 60) return { label: "Sedang", variant: "warning" };
  return { label: "Berisiko", variant: "critical" };
}

/**
 * Determine the strictest temperature requirement in a list of items.
 */
export function getStrictestTemperature(
  items: ReadonlyArray<{ temperatureRequirement?: TemperatureRequirement }>
): TemperatureRequirement {
  if (items.some((item) => item.temperatureRequirement === "frozen")) {
    return "frozen";
  }
  if (items.some((item) => item.temperatureRequirement === "chilled")) {
    return "chilled";
  }
  return "ambient";
}

/**
 * Evaluate full cold-chain shipping cost, transit estimate, safety margin, and radius guardrail.
 */
export function evaluateColdChain({
  items,
  method,
  distanceKm = 0,
}: {
  items: ReadonlyArray<ColdChainEvalItem>;
  method: ShippingMethod;
  distanceKm?: number;
}): ColdChainEvaluation {
  const rate = SHIPPING_RATES[method];
  const safeDistanceKm = Math.max(0, distanceKm);
  const totalWeightGrams = items.reduce(
    (sum, item) => sum + item.unitWeightGrams * item.qty,
    0
  );
  const hasFrozen = items.some((item) => item.temperatureRequirement === "frozen");
  const strictestTemp = getStrictestTemperature(items);

  const transitMinutes = Math.round(
    rate.baseDispatchMin + safeDistanceKm * rate.minPerKm
  );
  const safetyMarginMinutes = estimateMeltingMinutes(
    method,
    strictestTemp,
    transitMinutes
  );
  const shippingCents = calculateShippingCents(
    totalWeightGrams,
    method,
    safeDistanceKm
  );
  const status = coldChainStatus(safetyMarginMinutes);

  if (hasFrozen && safeDistanceKm > rate.maxFrozenRadiusKm) {
    const blockReason =
      method === "priority_cold"
        ? `Jarak ${safeDistanceKm.toFixed(1)} km melebihi batas jangkauan maksimal ${rate.maxFrozenRadiusKm} km untuk produk beku.`
        : `Jarak ${safeDistanceKm.toFixed(1)} km melebihi batas aman ${rate.maxFrozenRadiusKm} km untuk produk beku — pilih metode pengiriman yang lebih cepat.`;

    return {
      shippingCents,
      transitMinutes,
      safetyMarginMinutes,
      status,
      isAllowed: false,
      blockReason,
    };
  }

  return {
    shippingCents,
    transitMinutes,
    safetyMarginMinutes,
    status,
    isAllowed: true,
  };
}
