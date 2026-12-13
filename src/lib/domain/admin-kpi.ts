import type { Order, Product } from "@/types/domain";

export interface TopSoldProduct {
  productId: string;
  name: string;
  qty: number;
}

export interface AdminKpiSummary {
  today: {
    salesCents: number;
    orderCount: number;
  };
  last7d: {
    salesCents: number;
    orderCount: number;
  };
  last30d: {
    salesCents: number;
    orderCount: number;
    avgOrderCents: number;
  };
  topProducts: TopSoldProduct[];
}

function atStartOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/**
 * Compute dynamic admin KPIs and top-selling products from orders and products.
 * Orders with status `cancelled` are excluded from all metrics.
 */
export function computeAdminKpis(
  orders: ReadonlyArray<Order>,
  products: ReadonlyArray<Product>,
  now: Date = new Date(),
  topLimit: number = 5
): AdminKpiSummary {
  const todayStartMs = atStartOfDay(now).getTime();
  const sevenDaysAgoMs = todayStartMs - 7 * 86_400_000;
  const thirtyDaysAgoMs = todayStartMs - 30 * 86_400_000;

  const activeOrders = orders.filter((o) => o.status !== "cancelled");

  let salesToday = 0;
  let countToday = 0;
  let sales7d = 0;
  let count7d = 0;
  let sales30d = 0;
  let count30d = 0;

  const quantityByProduct: Record<string, number> = {};
  const snapshotNameByProduct: Record<string, string> = {};

  for (const order of activeOrders) {
    const createdMs = new Date(order.createdAt).getTime();
    if (Number.isFinite(createdMs)) {
      if (createdMs >= todayStartMs) {
        salesToday += order.totalCents;
        countToday += 1;
      }
      if (createdMs >= sevenDaysAgoMs) {
        sales7d += order.totalCents;
        count7d += 1;
      }
      if (createdMs >= thirtyDaysAgoMs) {
        sales30d += order.totalCents;
        count30d += 1;
      }
    }

    for (const item of order.items) {
      quantityByProduct[item.productId] =
        (quantityByProduct[item.productId] ?? 0) + item.quantity;
      if (!snapshotNameByProduct[item.productId] && item.productNameSnapshot) {
        snapshotNameByProduct[item.productId] = item.productNameSnapshot;
      }
    }
  }

  const productNameById = new Map(products.map((p) => [p.id, p.name]));

  const topProducts: TopSoldProduct[] = Object.entries(quantityByProduct)
    .map(([productId, qty]) => ({
      productId,
      qty,
      name:
        productNameById.get(productId) ??
        snapshotNameByProduct[productId] ??
        productId,
    }))
    .sort((a, b) => {
      if (b.qty !== a.qty) return b.qty - a.qty;
      return a.name.localeCompare(b.name);
    })
    .slice(0, topLimit);

  return {
    today: {
      salesCents: salesToday,
      orderCount: countToday,
    },
    last7d: {
      salesCents: sales7d,
      orderCount: count7d,
    },
    last30d: {
      salesCents: sales30d,
      orderCount: count30d,
      avgOrderCents: count30d > 0 ? Math.round(sales30d / count30d) : 0,
    },
    topProducts,
  };
}
