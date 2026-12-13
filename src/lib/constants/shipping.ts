import type { ShippingMethod } from "@/types/domain";

export interface ShippingRate {
  method: ShippingMethod;
  label: string;
  description: string;
  baseCents: number;
  perHalfKgCents: number;
  perKmCents: number;
  coldPackagingCents: number;
  estimatedDays: string;
  thermalHoldMinutes: number;
  baseDispatchMin: number;
  minPerKm: number;
  maxFrozenRadiusKm: number;
}

export const SHIPPING_RATES: Record<ShippingMethod, ShippingRate> = {
  standard: {
    method: "standard",
    label: "Pengiriman Standar",
    description: "Kemasan insulasi, 3-5 hari kerja",
    baseCents: 599,
    perHalfKgCents: 99,
    perKmCents: 5,
    coldPackagingCents: 199,
    estimatedDays: "3-5 hari",
    thermalHoldMinutes: 220,
    baseDispatchMin: 50,
    minPerKm: 3.0,
    maxFrozenRadiusKm: 15,
  },
  express: {
    method: "express",
    label: "Pengiriman Ekspres",
    description: "Kemasan dingin premium, 1-2 hari kerja",
    baseCents: 999,
    perHalfKgCents: 149,
    perKmCents: 10,
    coldPackagingCents: 299,
    estimatedDays: "1-2 hari",
    thermalHoldMinutes: 290,
    baseDispatchMin: 35,
    minPerKm: 2.5,
    maxFrozenRadiusKm: 30,
  },
  priority_cold: {
    method: "priority_cold",
    label: "Prioritas Rantai Dingin",
    description: "Dijamin beku, pengiriman hari ini/besok",
    baseCents: 1499,
    perHalfKgCents: 199,
    perKmCents: 20,
    coldPackagingCents: 499,
    estimatedDays: "Hari ini/besok",
    thermalHoldMinutes: 390,
    baseDispatchMin: 20,
    minPerKm: 2.0,
    maxFrozenRadiusKm: 50,
  },
} as const;

export const MAX_FROZEN_RADIUS_KM = 50;
export const FREE_SHIPPING_THRESHOLD_CENTS = 7500;
export const PACKAGING_INSULATION_BONUS_MINUTES = 30;
