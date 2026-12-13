import { describe, expect, it } from "vitest";
import { computeAdminKpis } from "@/lib/domain/admin-kpi";
import type { Order, Product } from "@/types/domain";

function makeOrder(overrides: Partial<Order>): Order {
  return {
    id: "ord-1",
    profileId: "user-1",
    status: "paid",
    shippingMethod: "standard",
    paymentMethod: "qris",
    subtotalCents: 1000,
    shippingCents: 500,
    discountCents: 0,
    totalCents: 1500,
    distanceKm: 3,
    deliverySlotStart: "2026-12-14T10:00:00.000Z",
    deliverySlotEnd: "2026-12-14T12:00:00.000Z",
    deliveryAddress: {
      fullName: "Test",
      street: "Jl. Test",
      city: "Jakarta",
      state: "DKI Jakarta",
      zip: "12190",
      phone: "08123456789",
    },
    meltingEstimateMinutes: 180,
    items: [],
    createdAt: "2026-12-13T08:00:00.000Z",
    updatedAt: "2026-12-13T08:00:00.000Z",
    ...overrides,
  };
}

const PRODUCTS: Product[] = [
  {
    id: "p-1",
    slug: "salmon",
    categoryId: "cat-1",
    name: "Fillet Salmon",
    description: "Salmon segar",
    imageUrl: "/images/products/wild-salmon.webp",
    priceCents: 1500,
    weightGrams: 500,
    temperatureRequirement: "frozen",
    dietTags: [],
    inventoryAvailable: 10,
    isActive: true,
    createdAt: "2026-12-01T00:00:00.000Z",
  },
  {
    id: "p-2",
    slug: "ayam",
    categoryId: "cat-1",
    name: "Ayam Panggang",
    description: "Ayam enak",
    imageUrl: "/images/products/chicken-bowl.webp",
    priceCents: 900,
    weightGrams: 350,
    temperatureRequirement: "frozen",
    dietTags: [],
    inventoryAvailable: 10,
    isActive: true,
    createdAt: "2026-12-01T00:00:00.000Z",
  },
];

describe("computeAdminKpis", () => {
  const now = new Date("2026-12-13T12:00:00");

  it("aggregates today, 7d, 30d sales, average order, and top products excluding cancelled orders", () => {
    const orders: Order[] = [
      makeOrder({
        id: "ord-today",
        status: "paid",
        totalCents: 2000,
        createdAt: "2026-12-13T09:00:00",
        items: [
          {
            id: "i-1",
            orderId: "ord-today",
            productId: "p-1",
            productNameSnapshot: "Fillet Salmon",
            productImageSnapshot: "/images/products/wild-salmon.webp",
            productSlugSnapshot: "salmon",
            quantity: 3,
            unitPriceCents: 500,
            lineWeightGrams: 500,
            lineTotalCents: 1500,
          },
        ],
      }),
      makeOrder({
        id: "ord-5d",
        status: "delivered",
        totalCents: 4000,
        createdAt: "2026-12-08T10:00:00",
        items: [
          {
            id: "i-2",
            orderId: "ord-5d",
            productId: "p-2",
            productNameSnapshot: "Ayam Panggang",
            productImageSnapshot: "/images/products/chicken-bowl.webp",
            productSlugSnapshot: "ayam",
            quantity: 5,
            unitPriceCents: 800,
            lineWeightGrams: 350,
            lineTotalCents: 4000,
          },
        ],
      }),
      makeOrder({
        id: "ord-20d",
        status: "shipped",
        totalCents: 3000,
        createdAt: "2026-11-23T10:00:00",
        items: [
          {
            id: "i-3",
            orderId: "ord-20d",
            productId: "p-1",
            productNameSnapshot: "Fillet Salmon",
            productImageSnapshot: "/images/products/wild-salmon.webp",
            productSlugSnapshot: "salmon",
            quantity: 4,
            unitPriceCents: 500,
            lineWeightGrams: 500,
            lineTotalCents: 2000,
          },
        ],
      }),
      makeOrder({
        id: "ord-cancelled",
        status: "cancelled",
        totalCents: 99999,
        createdAt: "2026-12-13T10:00:00",
        items: [
          {
            id: "i-4",
            orderId: "ord-cancelled",
            productId: "p-2",
            productNameSnapshot: "Ayam Panggang",
            productImageSnapshot: "/images/products/chicken-bowl.webp",
            productSlugSnapshot: "ayam",
            quantity: 100,
            unitPriceCents: 999,
            lineWeightGrams: 350,
            lineTotalCents: 99900,
          },
        ],
      }),
    ];

    const summary = computeAdminKpis(orders, PRODUCTS, now);

    expect(summary.today).toEqual({ salesCents: 2000, orderCount: 1 });
    expect(summary.last7d).toEqual({ salesCents: 6000, orderCount: 2 });
    expect(summary.last30d).toEqual({
      salesCents: 9000,
      orderCount: 3,
      avgOrderCents: 3000,
    });
    expect(summary.topProducts).toEqual([
      { productId: "p-1", name: "Fillet Salmon", qty: 7 },
      { productId: "p-2", name: "Ayam Panggang", qty: 5 },
    ]);
  });
});
