"use client";

import {
  Clock,
  Truck,
  Package,
  CheckCircle2,
  CreditCard,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useAdminOrdersQuery,
  useUpdateOrderStatusMutation,
} from "@/hooks/queries/use-admin-orders";
import { getNextOrderStatus } from "@/lib/domain/order-fsm";
import { formatCurrency } from "@/lib/utils/currency";
import { formatDate } from "@/lib/utils/datetime";
import { toast } from "sonner";
import type { OrderStatus } from "@/types/domain";

const COLUMNS: {
  status: OrderStatus;
  label: string;
  Icon: React.ElementType;
  color: string;
}[] = [
  { status: "pending", label: "Menunggu", Icon: Clock, color: "bg-yellow-500" },
  { status: "paid", label: "Dibayar", Icon: CreditCard, color: "bg-blue-500" },
  { status: "packed", label: "Dikemas", Icon: Package, color: "bg-indigo-500" },
  { status: "shipped", label: "Dikirim", Icon: Truck, color: "bg-teal-500" },
  {
    status: "delivered",
    label: "Terkirim",
    Icon: CheckCircle2,
    color: "bg-green-500",
  },
];

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Menunggu",
  paid: "Dibayar",
  packed: "Dikemas",
  shipped: "Dikirim",
  delivered: "Terkirim",
  cancelled: "Dibatalkan",
};

export function FulfillmentBoard() {
  const { data: orders = [], isLoading } = useAdminOrdersQuery();
  const updateStatusMutation = useUpdateOrderStatusMutation();

  const advance = async (orderId: string, currentStatus: OrderStatus) => {
    const next = getNextOrderStatus(currentStatus);
    if (!next) return;
    try {
      await updateStatusMutation.mutateAsync({ orderId, status: next });
      toast.success(
        `Pesanan #${orderId.slice(0, 8)} dipindahkan ke ${STATUS_LABELS[next]}`
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Gagal memperbarui status pesanan"
      );
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Papan Pemenuhan Pesanan</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {COLUMNS.map((col) => (
              <div key={col.status} className="space-y-3">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-24 w-full" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {COLUMNS.map((col) => {
              const colOrders = orders.filter((o) => o.status === col.status);
              return (
                <div key={col.status} className="space-y-3">
                  <div className="flex items-center gap-2">
                    <div className={`h-2 w-2 rounded-full ${col.color}`} />
                    <h3 className="text-sm font-semibold text-slate-700">
                      {col.label}
                    </h3>
                    <Badge variant="secondary" className="ml-auto">
                      {colOrders.length}
                    </Badge>
                  </div>
                  <Separator />
                  {colOrders.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-4">
                      Tidak ada pesanan
                    </p>
                  ) : (
                    colOrders.map((order) => {
                      const next = getNextOrderStatus(order.status);
                      return (
                        <div
                          key={order.id}
                          className="rounded-lg border bg-white p-3 space-y-2 text-sm shadow-sm"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-xs">
                              #{order.id.slice(0, 8)}
                            </span>
                            <span className="text-xs text-slate-500">
                              {formatDate(order.createdAt)}
                            </span>
                          </div>
                          <p className="font-semibold">
                            {formatCurrency(order.totalCents)}
                          </p>
                          <p className="text-xs text-slate-500">
                            {order.items.length} barang &middot;{" "}
                            {order.shippingMethod.replace("_", " ")}
                          </p>
                          {next && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="w-full text-xs"
                              disabled={updateStatusMutation.isPending}
                              onClick={() => advance(order.id, order.status)}
                            >
                              Pindah ke {STATUS_LABELS[next]}
                            </Button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
