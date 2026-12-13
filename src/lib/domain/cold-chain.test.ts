import { describe, expect, it } from "vitest";
import { evaluateColdChain } from "@/lib/domain/cold-chain";

const FROZEN_ITEMS = [
  {
    unitWeightGrams: 500,
    qty: 2,
    temperatureRequirement: "frozen" as const,
  },
];

const AMBIENT_ITEMS = [
  {
    unitWeightGrams: 400,
    qty: 1,
    temperatureRequirement: "ambient" as const,
  },
];

describe("cold-chain domain evaluation", () => {
  it("ranks safety margin priority_cold > express > standard", () => {
    for (const distanceKm of [0, 5, 10, 15]) {
      const standard = evaluateColdChain({
        items: FROZEN_ITEMS,
        method: "standard",
        distanceKm,
      });
      const express = evaluateColdChain({
        items: FROZEN_ITEMS,
        method: "express",
        distanceKm,
      });
      const priority = evaluateColdChain({
        items: FROZEN_ITEMS,
        method: "priority_cold",
        distanceKm,
      });

      expect(priority.safetyMarginMinutes).toBeGreaterThan(
        express.safetyMarginMinutes
      );
      expect(express.safetyMarginMinutes).toBeGreaterThan(
        standard.safetyMarginMinutes
      );
    }
  });

  it("matches calibrated safety margin at 0 km and max radius", () => {
    expect(
      evaluateColdChain({ items: FROZEN_ITEMS, method: "standard", distanceKm: 0 })
    ).toMatchObject({
      safetyMarginMinutes: 140,
      status: { variant: "safe" },
      isAllowed: true,
    });

    expect(
      evaluateColdChain({ items: FROZEN_ITEMS, method: "standard", distanceKm: 15 })
    ).toMatchObject({
      safetyMarginMinutes: 95,
      status: { variant: "warning" },
      isAllowed: true,
    });

    expect(
      evaluateColdChain({ items: FROZEN_ITEMS, method: "express", distanceKm: 0 })
    ).toMatchObject({
      safetyMarginMinutes: 225,
      status: { variant: "safe" },
      isAllowed: true,
    });

    expect(
      evaluateColdChain({ items: FROZEN_ITEMS, method: "express", distanceKm: 30 })
    ).toMatchObject({
      safetyMarginMinutes: 150,
      status: { variant: "safe" },
      isAllowed: true,
    });

    expect(
      evaluateColdChain({
        items: FROZEN_ITEMS,
        method: "priority_cold",
        distanceKm: 0,
      })
    ).toMatchObject({
      safetyMarginMinutes: 340,
      status: { variant: "safe" },
      isAllowed: true,
    });

    expect(
      evaluateColdChain({
        items: FROZEN_ITEMS,
        method: "priority_cold",
        distanceKm: 50,
      })
    ).toMatchObject({
      safetyMarginMinutes: 240,
      status: { variant: "safe" },
      isAllowed: true,
    });
  });

  it("blocks frozen items exceeding method radius (>15 / >30 / >50 km)", () => {
    const standardOver = evaluateColdChain({
      items: FROZEN_ITEMS,
      method: "standard",
      distanceKm: 16,
    });
    expect(standardOver.isAllowed).toBe(false);
    expect(standardOver.blockReason).toMatch(/15 km/i);

    const expressOver = evaluateColdChain({
      items: FROZEN_ITEMS,
      method: "express",
      distanceKm: 31,
    });
    expect(expressOver.isAllowed).toBe(false);
    expect(expressOver.blockReason).toMatch(/30 km/i);

    const priorityOver = evaluateColdChain({
      items: FROZEN_ITEMS,
      method: "priority_cold",
      distanceKm: 51,
    });
    expect(priorityOver.isAllowed).toBe(false);
    expect(priorityOver.blockReason).toMatch(/50 km/i);
  });

  it("allows ambient-only carts beyond 50 km", () => {
    const ambientFar = evaluateColdChain({
      items: AMBIENT_ITEMS,
      method: "standard",
      distanceKm: 60,
    });
    expect(ambientFar.isAllowed).toBe(true);
    expect(ambientFar.blockReason).toBeUndefined();
  });
});
