"use client";

import {
  CreditCard,
  MapPin,
  Package,
  Snowflake,
  Truck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { SHIPPING_RATES } from "@/lib/constants/shipping";
import { coldChainStatus } from "@/lib/domain/cold-chain";
import { formatCurrency } from "@/lib/utils/currency";
import {
  formatDate,
  formatDateTime,
  formatTimeRange,
} from "@/lib/utils/datetime";
import type {
  InventoryBatch,
  Order,
  OrderStatus,
  PaymentMethod,
} from "@/types/domain";

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Menunggu",
  paid: "Dibayar",
  packed: "Dikemas",
  shipped: "Dikirim",
  delivered: "Terkirim",
  cancelled: "Dibatalkan",
};

const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  bca_va: "BCA Virtual Account",
  mandiri_va: "Mandiri Virtual Account",
  bni_va: "BNI Virtual Account",
  bri_va: "BRI Virtual Account",
  gopay: "GoPay",
  qris: "QRIS",
  credit_card: "Kartu Kredit",
};

interface OrderDetailDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: Order | null;
  batches: InventoryBatch[];
}

export function OrderDetailDrawer({
  open,
  onOpenChange,
  order,
  batches,
}: OrderDetailDrawerProps) {
  if (!order) return null;

  const batchById = new Map(batches.map((b) => [b.id, b]));
  const coldStatus = coldChainStatus(order.meltingEstimateMinutes);
  const shippingLabel =
    SHIPPING_RATES[order.shippingMethod]?.label ?? order.shippingMethod;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto p-0">
        <SheetHeader className="border-b p-5">
          <div className="flex items-center justify-between gap-2 pr-6">
            <SheetTitle className="font-mono text-base">
              Pesanan #{order.id.slice(0, 8)}
            </SheetTitle>
            <Badge variant="secondary">{STATUS_LABELS[order.status]}</Badge>
          </div>
          <SheetDescription>
            Dibuat {formatDateTime(order.createdAt)} &middot;{" "}
            {order.profileId ? "Member" : "Tamu (Guest)"}
          </SheetDescription>
        </SheetHeader>

        <div className="p-5 space-y-5 text-sm">
          {/* Order items + FEFO batch allocations */}
          <div className="space-y-3">
            <h3 className="font-semibold text-slate-900 flex items-center gap-1.5">
              <Package className="h-4 w-4 text-teal-600" />
              Rincian Produk & Alokasi Batch FEFO
            </h3>
            <div className="space-y-3">
              {order.items.map((item) => {
                const allocations =
                  item.batchAllocations && item.batchAllocations.length > 0
                    ? item.batchAllocations
                    : item.inventoryBatchId
                      ? [
                          {
                            id: `fallback-${item.id}`,
                            orderItemId: item.id,
                            inventoryBatchId: item.inventoryBatchId,
                            quantity: item.quantity,
                          },
                        ]
                      : [];

                return (
                  <div
                    key={item.id}
                    className="rounded-lg border p-3 space-y-2 bg-slate-50/50"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.productImageSnapshot}
                          alt={item.productNameSnapshot}
                          className="h-11 w-11 rounded-md object-cover border bg-white shrink-0"
                        />
                        <div>
                          <p className="font-medium text-slate-900">
                            {item.productNameSnapshot}
                          </p>
                          <p className="text-xs text-slate-500">
                            {item.quantity} &times;{" "}
                            {formatCurrency(item.unitPriceCents)}
                          </p>
                        </div>
                      </div>
                      <span className="font-semibold text-slate-900">
                        {formatCurrency(item.lineTotalCents)}
                      </span>
                    </div>

                    {allocations.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {allocations.map((alloc) => {
                          const batch = batchById.get(alloc.inventoryBatchId);
                          return (
                            <Badge
                              key={alloc.id}
                              variant="outline"
                              className="font-mono text-xs bg-white"
                            >
                              {batch?.batchCode ?? alloc.inventoryBatchId} &times;{" "}
                              {alloc.quantity}
                            </Badge>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <Separator />

          {/* Payment summary */}
          <div className="space-y-2">
            <h3 className="font-semibold text-slate-900 flex items-center gap-1.5">
              <CreditCard className="h-4 w-4 text-teal-600" />
              Pembayaran
            </h3>
            <div className="flex justify-between text-slate-600">
              <span>Metode</span>
              <span className="font-medium text-slate-900">
                {PAYMENT_METHOD_LABELS[order.paymentMethod] ??
                  order.paymentMethod}
              </span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span>{formatCurrency(order.subtotalCents)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Ongkir ({shippingLabel})</span>
              <span>{formatCurrency(order.shippingCents)}</span>
            </div>
            {order.discountCents > 0 && (
              <div className="flex justify-between text-slate-600">
                <span>Diskon</span>
                <span className="text-green-600">
                  -{formatCurrency(order.discountCents)}
                </span>
              </div>
            )}
            <div className="flex justify-between font-bold text-base pt-1">
              <span>Total</span>
              <span className="text-teal-700">
                {formatCurrency(order.totalCents)}
              </span>
            </div>
          </div>

          <Separator />

          {/* Delivery & Cold-Chain */}
          <div className="space-y-2">
            <h3 className="font-semibold text-slate-900 flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-teal-600" />
              Alamat & Rantai Dingin
            </h3>
            <div className="rounded-lg border p-3 space-y-1 bg-white">
              <p className="font-medium text-slate-900">
                {order.deliveryAddress.fullName} ({order.deliveryAddress.phone})
              </p>
              <p className="text-slate-600">
                {order.deliveryAddress.street}, {order.deliveryAddress.city},{" "}
                {order.deliveryAddress.state} {order.deliveryAddress.zip}
              </p>
              <p className="text-xs text-slate-500 pt-1">
                Jarak dari gudang:{" "}
                <strong>{order.distanceKm.toFixed(1)} km</strong>
                {order.deliveryAddress.lat != null &&
                  order.deliveryAddress.lng != null && (
                    <span>
                      {" "}
                      ({order.deliveryAddress.lat.toFixed(4)},{" "}
                      {order.deliveryAddress.lng.toFixed(4)})
                    </span>
                  )}
              </p>
            </div>

            <div className="flex items-center justify-between rounded-lg border p-3 bg-white">
              <div className="flex items-center gap-2 text-slate-700">
                <Truck className="h-4 w-4 text-slate-400" />
                <div>
                  <p className="text-xs text-slate-500">Slot Pengiriman</p>
                  <p className="font-medium">
                    {formatDate(order.deliverySlotStart)} &middot;{" "}
                    {formatTimeRange(
                      order.deliverySlotStart,
                      order.deliverySlotEnd
                    )}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border p-3 bg-slate-50">
              <div className="flex items-center gap-2">
                <Snowflake className="h-4 w-4 text-cyan-600" />
                <div>
                  <p className="text-xs text-slate-500">
                    Estimasi Margin Rantai Dingin
                  </p>
                  <p className="font-medium">
                    {order.meltingEstimateMinutes} menit
                  </p>
                </div>
              </div>
              <Badge
                className={
                  coldStatus.variant === "safe"
                    ? "bg-green-100 text-green-800 border-0"
                    : coldStatus.variant === "warning"
                      ? "bg-amber-100 text-amber-800 border-0"
                      : "bg-red-100 text-red-800 border-0"
                }
              >
                {coldStatus.label}
              </Badge>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
