"use client";

import {
  CalendarDays,
  CalendarRange,
  TrendingUp,
  Package,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminOrdersQuery } from "@/hooks/queries/use-admin-orders";
import { useAdminProductsQuery } from "@/hooks/queries/use-admin-products";
import { computeAdminKpis } from "@/lib/domain/admin-kpi";
import { formatCurrency } from "@/lib/utils/currency";

interface KpiItem {
  title: string;
  value: string;
  subtitle: string;
  Icon: React.ElementType;
  color: string;
}

export function KpiCards() {
  const { data: orders, isLoading: ordersLoading } = useAdminOrdersQuery();
  const { data: products, isLoading: productsLoading } =
    useAdminProductsQuery();

  if (ordersLoading || productsLoading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Card key={index}>
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-32" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-28 mb-2" />
                <Skeleton className="h-3 w-20" />
              </CardContent>
            </Card>
          ))}
        </div>
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-56" />
          </CardHeader>
          <CardContent className="space-y-2">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-4 w-full" />
            ))}
          </CardContent>
        </Card>
      </div>
    );
  }

  const summary = computeAdminKpis(orders ?? [], products ?? []);

  const kpis: KpiItem[] = [
    {
      title: "Penjualan (Hari Ini)",
      value: formatCurrency(summary.today.salesCents),
      subtitle: `${summary.today.orderCount} pesanan`,
      Icon: CalendarDays,
      color: "text-cyan-600 bg-cyan-50",
    },
    {
      title: "Penjualan (7 Hari)",
      value: formatCurrency(summary.last7d.salesCents),
      subtitle: `${summary.last7d.orderCount} pesanan`,
      Icon: CalendarRange,
      color: "text-blue-600 bg-blue-50",
    },
    {
      title: "Penjualan (30 Hari)",
      value: formatCurrency(summary.last30d.salesCents),
      subtitle: `${summary.last30d.orderCount} pesanan`,
      Icon: TrendingUp,
      color: "text-teal-600 bg-teal-50",
    },
    {
      title: "Rata-rata Pesanan (30h)",
      value: formatCurrency(summary.last30d.avgOrderCents),
      subtitle: "jendela bergulir",
      Icon: Package,
      color: "text-orange-600 bg-orange-50",
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <Card key={kpi.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">
                {kpi.title}
              </CardTitle>
              <div className={`rounded-md p-2 ${kpi.color}`}>
                <kpi.Icon className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{kpi.value}</p>
              <p className="text-xs text-slate-500 mt-1">{kpi.subtitle}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Produk Terlaris (berdasarkan unit terjual)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {summary.topProducts.length === 0 ? (
            <p className="text-sm text-slate-500">Belum ada penjualan.</p>
          ) : (
            <div className="space-y-2">
              {summary.topProducts.map((item, index) => (
                <div
                  key={item.productId}
                  className="flex items-center justify-between text-sm"
                >
                  <span className="text-slate-700">
                    {index + 1}. {item.name}
                  </span>
                  <span className="font-semibold text-slate-900">
                    {item.qty} unit
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
