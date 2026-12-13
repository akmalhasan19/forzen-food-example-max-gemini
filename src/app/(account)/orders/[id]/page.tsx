"use client";

import { Suspense, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Bookmark,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  MapPin,
  Package,
  PackageX,
  RotateCcw,
  Thermometer,
  Truck,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { OrderPaymentPanel } from "@/components/features/orders/order-payment-panel";
import { OrderStatusStepper } from "@/components/features/orders/order-status-stepper";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useReorder } from "@/hooks/use-reorder";
import { SHIPPING_RATES } from "@/lib/constants/shipping";
import { coldChainStatus } from "@/lib/domain/cold-chain";
import { formatPrice } from "@/lib/utils/currency";
import { formatDate, formatTimeRange } from "@/lib/utils/datetime";
import { getOrderService } from "@/services/order.service";
import type { OrderStatus, PaymentMethod } from "@/types/domain";

const STATUS_BADGE: Record<
  OrderStatus,
  { label: string; className: string; Icon: React.ElementType }
> = {
  pending: {
    label: "Menunggu Pembayaran",
    className: "bg-yellow-100 text-yellow-800",
    Icon: Clock,
  },
  paid: {
    label: "Dibayar",
    className: "bg-blue-100 text-blue-800",
    Icon: CheckCircle2,
  },
  packed: {
    label: "Dikemas",
    className: "bg-indigo-100 text-indigo-800",
    Icon: Package,
  },
  shipped: {
    label: "Dikirim",
    className: "bg-teal-100 text-teal-800",
    Icon: Truck,
  },
  delivered: {
    label: "Terkirim",
    className: "bg-green-100 text-green-800",
    Icon: CheckCircle2,
  },
  cancelled: {
    label: "Dibatalkan",
    className: "bg-red-100 text-red-800",
    Icon: XCircle,
  },
};

const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  bca_va: "BCA Virtual Account",
  mandiri_va: "Mandiri Virtual Account",
  bni_va: "BNI Virtual Account",
  bri_va: "BRI Virtual Account",
  gopay: "GoPay",
  qris: "QRIS",
  credit_card: "Kartu Kredit",
};

function OrderDetailContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { reorder, reordering } = useReorder();

  const orderId = params?.id ?? "";
  const guestToken = searchParams.get("token") ?? undefined;

  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const orderQuery = useQuery({
    queryKey: ["order", orderId, guestToken ?? null],
    queryFn: () => getOrderService().byId(orderId, guestToken),
    enabled: Boolean(orderId),
    staleTime: 15_000,
  });

  if (orderQuery.isLoading) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8 md:px-6 lg:px-8 space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </main>
    );
  }

  const order = orderQuery.data;

  if (!order) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 text-center space-y-4">
        <PackageX className="h-16 w-16 mx-auto text-slate-300" />
        <h1 className="text-2xl font-bold text-slate-900">
          Pesanan Tidak Ditemukan
        </h1>
        <p className="text-sm text-slate-500">
          Pesanan tidak tersedia atau Anda tidak memiliki izin untuk melihatnya.
          Pastikan Anda membuka tautan lengkap atau sudah masuk ke akun Anda.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Link href="/orders">
            <Button variant="outline">Pesanan Saya</Button>
          </Link>
          <Link href="/products">
            <Button className="bg-teal-600 hover:bg-teal-700 text-white">
              Belanja Produk
            </Button>
          </Link>
        </div>
      </main>
    );
  }

  const statusCfg = STATUS_BADGE[order.status];
  const chainInfo = coldChainStatus(order.meltingEstimateMinutes);
  const rate = SHIPPING_RATES[order.shippingMethod];

  const handleCopyTrackingLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      toast.success("Tautan pelacakan pesanan disalin.");
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      toast.error("Gagal menyalin tautan.");
    }
  };

  const handleCancelOrder = async () => {
    setCancelling(true);
    try {
      await getOrderService().cancelByCustomer(order.id, guestToken);
      queryClient.invalidateQueries({ queryKey: ["order", order.id] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["admin"] });
      setCancelDialogOpen(false);
      toast.success("Pesanan berhasil dibatalkan dan stok telah dikembalikan.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal membatalkan pesanan."
      );
    } finally {
      setCancelling(false);
    }
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 md:px-6 lg:px-8 space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <Link
          href="/orders"
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-teal-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Pesanan Saya
        </Link>
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Pesanan #{order.id.slice(0, 12).toUpperCase()}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Dibuat {formatDate(order.createdAt)} &bull; Metode:{" "}
              {PAYMENT_METHOD_LABEL[order.paymentMethod]}
            </p>
          </div>
          <Badge className={`${statusCfg.className} border-0 gap-1.5 px-3 py-1`}>
            <statusCfg.Icon className="h-3.5 w-3.5" />
            {statusCfg.label}
          </Badge>
        </div>
      </div>

      {/* Guest Banner */}
      {order.profileId === null && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-sm text-blue-900">
            <Bookmark className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
            <p className="text-xs leading-relaxed">
              Simpan atau bookmark tautan ini untuk melacak pesanan Anda kapan
              saja. Untuk transaksi berikutnya, masuk atau daftar akun agar
              seluruh riwayat pesanan tersimpan otomatis di halaman Pesanan
              Saya.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopyTrackingLink}
            className="bg-white shrink-0 gap-1.5"
          >
            {copiedLink ? (
              <>
                <Check className="h-3.5 w-3.5 text-green-600" />
                Tersalin
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Salin Tautan
              </>
            )}
          </Button>
        </div>
      )}

      {/* Visual Stepper */}
      <OrderStatusStepper status={order.status} />

      {/* Payment Panel (only when status === pending) */}
      <OrderPaymentPanel order={order} guestToken={guestToken} />

      {/* Order Items */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            Rincian Produk ({order.items.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            {order.items.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3.5 justify-between"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Link
                    href={`/products/${item.productSlugSnapshot}`}
                    className="relative h-14 w-14 rounded-lg overflow-hidden bg-slate-100 shrink-0 border"
                  >
                    <Image
                      src={item.productImageSnapshot}
                      alt={item.productNameSnapshot}
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  </Link>
                  <div className="min-w-0">
                    <Link
                      href={`/products/${item.productSlugSnapshot}`}
                      className="font-medium text-sm text-slate-900 hover:text-teal-700 line-clamp-1"
                    >
                      {item.productNameSnapshot}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {formatPrice(item.unitPriceCents)} &times; {item.quantity}
                    </p>
                  </div>
                </div>
                <span className="font-semibold text-sm text-slate-900 shrink-0">
                  {formatPrice(item.lineTotalCents)}
                </span>
              </div>
            ))}
          </div>

          <Separator />

          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span>{formatPrice(order.subtotalCents)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Ongkir ({rate.label})</span>
              <span>{formatPrice(order.shippingCents)}</span>
            </div>
            {order.discountCents > 0 && (
              <div className="flex justify-between text-green-600">
                <span>Diskon</span>
                <span>-{formatPrice(order.discountCents)}</span>
              </div>
            )}
            <Separator className="my-2" />
            <div className="flex justify-between font-bold text-base text-slate-900">
              <span>Total</span>
              <span className="text-teal-700">
                {formatPrice(order.totalCents)}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Delivery & Cold-Chain Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-teal-600" />
              Alamat Pengiriman
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-slate-600 space-y-1">
            <p className="font-medium text-slate-900">
              {order.deliveryAddress.fullName}
            </p>
            <p>{order.deliveryAddress.phone}</p>
            <p>{order.deliveryAddress.street}</p>
            <p>
              {order.deliveryAddress.city}, {order.deliveryAddress.state}{" "}
              {order.deliveryAddress.zip}
            </p>
            {order.distanceKm > 0 && (
              <p className="text-xs text-slate-400 pt-1">
                Jarak pengiriman: {order.distanceKm.toFixed(1)} km
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
              <Thermometer className="h-4 w-4 text-cyan-600" />
              Jadwal &amp; Rantai Dingin
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-slate-600 space-y-1.5">
            <p className="font-medium text-slate-900">
              {formatDate(order.deliverySlotStart)}
            </p>
            <p>{formatTimeRange(order.deliverySlotStart, order.deliverySlotEnd)}</p>
            <p className="text-xs text-slate-500">Metode: {rate.label}</p>
            <div className="pt-1">
              <span className="text-xs text-slate-600">
                Margin rantai dingin: ~{order.meltingEstimateMinutes} menit (
                <span
                  className={
                    chainInfo.variant === "safe"
                      ? "text-green-600 font-semibold"
                      : chainInfo.variant === "warning"
                        ? "text-amber-600 font-semibold"
                        : "text-red-600 font-semibold"
                  }
                >
                  {chainInfo.label}
                </span>
                )
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <Button
          type="button"
          onClick={() => reorder(order.items)}
          disabled={reordering}
          className="bg-teal-600 hover:bg-teal-700 text-white gap-1.5"
        >
          <RotateCcw className="h-4 w-4" />
          {reordering ? "Memuat Stok..." : "Pesan Lagi"}
        </Button>

        {order.status === "pending" && (
          <Button
            type="button"
            variant="outline"
            onClick={() => setCancelDialogOpen(true)}
            className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
          >
            Batalkan Pesanan
          </Button>
        )}
      </div>

      {/* Cancel Confirmation Dialog */}
      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Batalkan Pesanan Ini?</DialogTitle>
            <DialogDescription>
              Pesanan #{order.id.slice(0, 12).toUpperCase()} akan dibatalkan dan
              seluruh stok produk akan dikembalikan ke gudang.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setCancelDialogOpen(false)}
              disabled={cancelling}
            >
              Kembali
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleCancelOrder}
              disabled={cancelling}
            >
              {cancelling ? "Membatalkan..." : "Ya, Batalkan Pesanan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}

export default function OrderDetailPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-3xl px-4 py-8 md:px-6 lg:px-8 space-y-6">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </main>
      }
    >
      <OrderDetailContent />
    </Suspense>
  );
}
