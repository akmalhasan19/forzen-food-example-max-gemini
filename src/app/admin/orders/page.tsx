"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  CreditCard,
  Eye,
  Package,
  Truck,
  XCircle,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { OrderDetailDrawer } from "@/components/features/admin/order-detail-drawer";
import { useInventoryBatchesQuery } from "@/hooks/queries/use-admin-inventory";
import {
  useAdminOrdersQuery,
  useUpdateOrderStatusMutation,
} from "@/hooks/queries/use-admin-orders";
import {
  ORDER_STATUS_FLOW,
  getNextOrderStatus,
  shouldRestockOnCancel,
} from "@/lib/domain/order-fsm";
import { formatCurrency } from "@/lib/utils/currency";
import { formatDate, formatTimeRange } from "@/lib/utils/datetime";
import { toast } from "sonner";
import type { Order, OrderStatus } from "@/types/domain";

const BADGE_CONFIG: Record<
  OrderStatus,
  { label: string; color: string; Icon: React.ElementType }
> = {
  pending: {
    label: "Menunggu",
    color: "bg-yellow-100 text-yellow-800",
    Icon: Clock,
  },
  paid: {
    label: "Dibayar",
    color: "bg-blue-100 text-blue-800",
    Icon: CreditCard,
  },
  packed: {
    label: "Dikemas",
    color: "bg-indigo-100 text-indigo-800",
    Icon: Package,
  },
  shipped: {
    label: "Dikirim",
    color: "bg-teal-100 text-teal-800",
    Icon: Truck,
  },
  delivered: {
    label: "Terkirim",
    color: "bg-green-100 text-green-800",
    Icon: CheckCircle2,
  },
  cancelled: {
    label: "Dibatalkan",
    color: "bg-red-100 text-red-800",
    Icon: XCircle,
  },
};

const ALL_TABS: OrderStatus[] = [...ORDER_STATUS_FLOW, "cancelled"];

export default function AdminOrdersPage() {
  const [filter, setFilter] = useState<OrderStatus | "all">("all");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);

  const { data: orders = [], isLoading } = useAdminOrdersQuery();
  const { data: batches = [] } = useInventoryBatchesQuery();
  const updateStatusMutation = useUpdateOrderStatusMutation();

  const advanceStatus = async (order: Order) => {
    const next = getNextOrderStatus(order.status);
    if (!next) return;
    try {
      await updateStatusMutation.mutateAsync({
        orderId: order.id,
        status: next,
      });
      toast.success(
        `Pesanan #${order.id.slice(0, 8)} → ${BADGE_CONFIG[next].label}`
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Gagal memperbarui status pesanan"
      );
    }
  };

  const confirmCancel = async () => {
    if (!cancelTarget) return;
    try {
      await updateStatusMutation.mutateAsync({
        orderId: cancelTarget.id,
        status: "cancelled",
      });
      if (shouldRestockOnCancel(cancelTarget.status)) {
        toast.info(
          `Pesanan #${cancelTarget.id.slice(0, 8)} dibatalkan dan stok batch dikembalikan`
        );
      } else {
        toast.info(
          `Pesanan #${cancelTarget.id.slice(0, 8)} dibatalkan (stok tidak dikembalikan)`
        );
      }
      setCancelTarget(null);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Gagal membatalkan pesanan"
      );
    }
  };

  const filtered =
    filter === "all" ? orders : orders.filter((o) => o.status === filter);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Pesanan</h1>
        <p className="text-sm text-slate-500">{orders.length} total pesanan</p>
      </div>

      {/* Status filter tabs */}
      <div className="flex gap-2 flex-wrap">
        <Button
          variant={filter === "all" ? "default" : "outline"}
          size="sm"
          onClick={() => setFilter("all")}
        >
          Semua ({orders.length})
        </Button>
        {ALL_TABS.map((status) => {
          const count = orders.filter((o) => o.status === status).length;
          return (
            <Button
              key={status}
              variant={filter === status ? "default" : "outline"}
              size="sm"
              onClick={() => setFilter(status)}
            >
              {BADGE_CONFIG[status].label} ({count})
            </Button>
          );
        })}
      </div>

      {/* Order list */}
      <div className="space-y-3">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-28 w-full rounded-xl" />
          ))
        ) : filtered.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-slate-400">
              Tidak ada pesanan.
            </CardContent>
          </Card>
        ) : (
          filtered.map((order) => {
            const cfg = BADGE_CONFIG[order.status];
            const nextStatus = getNextOrderStatus(order.status);
            const canCancel =
              order.status !== "delivered" && order.status !== "cancelled";

            return (
              <Card key={order.id}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold">
                          #{order.id.slice(0, 8)}
                        </span>
                        <Badge className={`${cfg.color} border-0 gap-1`}>
                          <cfg.Icon className="h-3 w-3" />
                          {cfg.label}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-500">
                        {formatDate(order.createdAt)} &middot;{" "}
                        {order.items.length} barang &middot;{" "}
                        {order.shippingMethod.replace("_", " ")}
                      </p>
                      <p className="text-xs text-slate-500">
                        Pengiriman: {formatDate(order.deliverySlotStart)},{" "}
                        {formatTimeRange(
                          order.deliverySlotStart,
                          order.deliverySlotEnd
                        )}
                      </p>
                      <p className="text-xs text-slate-500">
                        Ke: {order.deliveryAddress.fullName},{" "}
                        {order.deliveryAddress.city},{" "}
                        {order.deliveryAddress.state}
                      </p>
                    </div>
                    <div className="text-right space-y-2">
                      <p className="text-lg font-bold text-teal-700">
                        {formatCurrency(order.totalCents)}
                      </p>
                      <div className="flex gap-1 justify-end flex-wrap">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-xs"
                          onClick={() => setSelectedOrder(order)}
                        >
                          <Eye className="h-3.5 w-3.5 mr-1" />
                          Detail
                        </Button>
                        {nextStatus && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-xs"
                            disabled={updateStatusMutation.isPending}
                            onClick={() => advanceStatus(order)}
                          >
                            Lanjutkan ke {BADGE_CONFIG[nextStatus].label}
                          </Button>
                        )}
                        {canCancel && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-xs text-red-600 hover:text-red-700"
                            disabled={updateStatusMutation.isPending}
                            onClick={() => setCancelTarget(order)}
                          >
                            Batalkan
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Cancel confirmation dialog */}
      <Dialog
        open={Boolean(cancelTarget)}
        onOpenChange={(isOpen) => {
          if (!isOpen) setCancelTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Batalkan Pesanan #{cancelTarget?.id.slice(0, 8)}?
            </DialogTitle>
            <DialogDescription>
              Tindakan ini akan mengubah status pesanan menjadi Dibatalkan.
            </DialogDescription>
          </DialogHeader>

          {cancelTarget && !shouldRestockOnCancel(cancelTarget.status) ? (
            <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">
                  Stok tidak dikembalikan karena kebijakan rantai dingin
                </p>
                <p className="text-xs mt-1">
                  Pesanan ini sudah berstatus <strong>Dikirim</strong>. Demi
                  keamanan pangan cold-chain, unit produk tidak dapat
                  dikembalikan ke stok siap jual.
                </p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-600">
              Stok yang dialokasikan pada batch FEFO akan otomatis dikembalikan
              ke inventaris siap jual.
            </p>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelTarget(null)}>
              Kembali
            </Button>
            <Button
              variant="destructive"
              disabled={updateStatusMutation.isPending}
              onClick={confirmCancel}
            >
              {updateStatusMutation.isPending
                ? "Membatalkan..."
                : "Ya, Batalkan Pesanan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <OrderDetailDrawer
        open={Boolean(selectedOrder)}
        onOpenChange={(isOpen) => {
          if (!isOpen) setSelectedOrder(null);
        }}
        order={selectedOrder}
        batches={batches}
      />
    </div>
  );
}
