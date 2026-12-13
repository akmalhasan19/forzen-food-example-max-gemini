"use client";

import { useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Package,
  RotateCcw,
  ShoppingBag,
  Truck,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { LAST_GUEST_ORDER_STORAGE_KEY } from "@/app/(shop)/checkout/page";
import { useOrdersQuery } from "@/hooks/queries/use-orders-query";
import { useReorder } from "@/hooks/use-reorder";
import { SHIPPING_RATES } from "@/lib/constants/shipping";
import { formatCurrency } from "@/lib/utils/currency";
import { formatDate, formatTimeRange } from "@/lib/utils/datetime";
import { useAuthStore } from "@/store/auth-store";
import type { Order, OrderStatus } from "@/types/domain";

const STATUS_CONFIG: Record<
  OrderStatus,
  { label: string; variant: string; Icon: React.ElementType }
> = {
  pending: {
    label: "Menunggu",
    variant: "bg-yellow-100 text-yellow-800",
    Icon: Clock,
  },
  paid: {
    label: "Dibayar",
    variant: "bg-blue-100 text-blue-800",
    Icon: Package,
  },
  packed: {
    label: "Dikemas",
    variant: "bg-indigo-100 text-indigo-800",
    Icon: Package,
  },
  shipped: {
    label: "Dikirim",
    variant: "bg-teal-100 text-teal-800",
    Icon: Truck,
  },
  delivered: {
    label: "Terkirim",
    variant: "bg-green-100 text-green-800",
    Icon: CheckCircle2,
  },
  cancelled: {
    label: "Dibatalkan",
    variant: "bg-red-100 text-red-800",
    Icon: XCircle,
  },
};

function OrderCard({ order }: { order: Order }) {
  const [expanded, setExpanded] = useState(false);
  const { reorder, reordering } = useReorder();
  const cfg = STATUS_CONFIG[order.status];
  const shippingLabel = SHIPPING_RATES[order.shippingMethod]?.label ?? order.shippingMethod;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="space-y-1">
            <CardTitle className="text-base">
              Pesanan #{order.id.slice(0, 12).toUpperCase()}
            </CardTitle>
            <p className="text-xs text-slate-500">
              {formatDate(order.createdAt)}
            </p>
          </div>
          <Badge className={`${cfg.variant} border-0 gap-1`}>
            <cfg.Icon className="h-3 w-3" />
            {cfg.label}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Compact product preview */}
        {order.items.length > 0 && (
          <div className="flex items-center gap-3 rounded-lg bg-slate-50 p-2.5 border border-slate-100">
            <div className="relative h-12 w-12 rounded-md overflow-hidden bg-white border shrink-0">
              <Image
                src={order.items[0].productImageSnapshot}
                alt={order.items[0].productNameSnapshot}
                fill
                sizes="48px"
                className="object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-slate-900 line-clamp-1">
                {order.items[0].productNameSnapshot}
              </p>
              <p className="text-xs text-slate-500">
                {order.items.length > 1
                  ? `${order.items[0].quantity} pcs + ${order.items.length - 1} produk lainnya`
                  : `${order.items[0].quantity} pcs`}
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <span className="text-slate-500 text-xs">Pengiriman</span>
            <p className="font-medium">{shippingLabel}</p>
          </div>
          <div>
            <span className="text-slate-500 text-xs">Total</span>
            <p className="font-semibold text-teal-700">
              {formatCurrency(order.totalCents)}
            </p>
          </div>
          <div className="col-span-2">
            <span className="text-slate-500 text-xs">Jadwal Pengiriman</span>
            <p className="font-medium">
              {formatDate(order.deliverySlotStart)} &middot;{" "}
              {formatTimeRange(order.deliverySlotStart, order.deliverySlotEnd)}
            </p>
          </div>
        </div>

        <Button
          variant="ghost"
          size="sm"
          className="w-full"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? (
            <>
              Sembunyikan Barang <ChevronUp className="h-4 w-4 ml-1" />
            </>
          ) : (
            <>
              Lihat {order.items.length} Barang{" "}
              <ChevronDown className="h-4 w-4 ml-1" />
            </>
          )}
        </Button>

        {expanded && (
          <>
            <Separator />
            <div className="space-y-2.5">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 text-sm"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="relative h-9 w-9 rounded overflow-hidden bg-slate-100 shrink-0 border">
                      <Image
                        src={item.productImageSnapshot}
                        alt={item.productNameSnapshot}
                        fill
                        sizes="36px"
                        className="object-cover"
                      />
                    </div>
                    <Link
                      href={`/products/${item.productSlugSnapshot}`}
                      className="text-slate-700 hover:text-teal-700 line-clamp-1"
                    >
                      {item.productNameSnapshot} &times; {item.quantity}
                    </Link>
                  </div>
                  <span className="font-medium shrink-0">
                    {formatCurrency(item.lineTotalCents)}
                  </span>
                </div>
              ))}
              <Separator />
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Subtotal</span>
                <span>{formatCurrency(order.subtotalCents)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Ongkir</span>
                <span>{formatCurrency(order.shippingCents)}</span>
              </div>
              {order.discountCents > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Diskon</span>
                  <span className="text-green-600">
                    -{formatCurrency(order.discountCents)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold">
                <span>Total</span>
                <span className="text-teal-700">
                  {formatCurrency(order.totalCents)}
                </span>
              </div>
            </div>
          </>
        )}

        <Separator />

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <Link href={`/orders/${order.id}`}>
            <Button variant="outline" size="sm" className="gap-1.5">
              <ExternalLink className="h-3.5 w-3.5" />
              Lihat Detail &amp; Lacak
            </Button>
          </Link>
          <Button
            type="button"
            size="sm"
            onClick={() => reorder(order.items)}
            disabled={reordering}
            className="bg-teal-600 hover:bg-teal-700 text-white gap-1.5"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Pesan Lagi
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

const emptySubscribe = () => () => {};
const getLastGuestOrderSnapshot = (): string | null => {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage.getItem(LAST_GUEST_ORDER_STORAGE_KEY);
  } catch {
    return null;
  }
};
const getServerNull = (): string | null => null;

export default function OrdersPage() {
  const { user, isAuthenticated } = useAuthStore();
  const { data: orders, isLoading } = useOrdersQuery(user?.id);
  const lastGuestOrderUrl = useSyncExternalStore(
    emptySubscribe,
    getLastGuestOrderSnapshot,
    getServerNull
  );

  if (!isAuthenticated) {
    return (
      <main className="mx-auto max-w-lg px-4 py-16 text-center space-y-6">
        <div>
          <ShoppingBag className="h-16 w-16 mx-auto text-slate-300 mb-4" />
          <h1 className="text-2xl font-bold text-slate-900 mb-2">
            Pesanan Saya
          </h1>
          <p className="text-slate-500 mb-6">
            Masuk untuk melihat seluruh riwayat pesanan Anda.
          </p>
          <Link href="/login">
            <Button className="bg-teal-600 hover:bg-teal-700">Masuk</Button>
          </Link>
        </div>

        {lastGuestOrderUrl && (
          <Card className="text-left border-teal-200 bg-teal-50/40">
            <CardContent className="p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Pesanan Tamu Terakhir
                </p>
                <p className="text-xs text-slate-500">
                  Lacak pesanan yang baru Anda buat tanpa masuk.
                </p>
              </div>
              <Link href={lastGuestOrderUrl}>
                <Button size="sm" variant="outline">
                  Lacak Pesanan
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-6 md:px-6 lg:px-8 space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Pesanan Saya</h1>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-40 w-full rounded-lg" />
          ))}
        </div>
      ) : !orders || orders.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Package className="h-12 w-12 mx-auto text-slate-300 mb-3" />
            <p className="text-slate-500 mb-4">Belum ada pesanan.</p>
            <Link href="/products">
              <Button variant="outline" size="sm">
                Mulai Belanja
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </div>
      )}
    </main>
  );
}
