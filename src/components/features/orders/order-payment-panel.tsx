"use client";

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Building2, Check, Clock, Copy, CreditCard, Wallet } from "lucide-react";
import { toast } from "sonner";
import { MockQrisPayment } from "@/components/features/checkout/mock-qris-payment";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatPrice } from "@/lib/utils/currency";
import { getOrderService } from "@/services/order.service";
import type { Order, PaymentMethod } from "@/types/domain";

interface OrderPaymentPanelProps {
  order: Order;
  guestToken?: string;
  onPaymentConfirmed?: (updated: Order) => void;
}

const METHOD_LABELS: Record<PaymentMethod, string> = {
  bca_va: "BCA Virtual Account",
  mandiri_va: "Mandiri Virtual Account",
  bni_va: "BNI Virtual Account",
  bri_va: "BRI Virtual Account",
  gopay: "GoPay",
  qris: "QRIS",
  credit_card: "Kartu Kredit",
};

function formatCountdown(expiresAtIso: string, nowMs: number): string {
  const diff = Math.max(0, new Date(expiresAtIso).getTime() - nowMs);
  const totalSeconds = Math.floor(diff / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function OrderPaymentPanel({
  order,
  guestToken,
  onPaymentConfirmed,
}: OrderPaymentPanelProps) {
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const [copied, setCopied] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const isSimulationEnabled =
    process.env.NEXT_PUBLIC_DATA_SOURCE !== "supabase" ||
    process.env.NEXT_PUBLIC_ALLOW_SIMULATED_PAYMENT !== "false";

  const expiresAt =
    order.paymentInstructions?.expiresAt ??
    new Date(new Date(order.createdAt).getTime() + 24 * 3_600_000).toISOString();

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (order.status !== "pending") {
    return null;
  }

  const handleConfirmPayment = async () => {
    if (confirming) return;
    setConfirming(true);
    try {
      const updated = await getOrderService().confirmSimulatedPayment(
        order.id,
        guestToken
      );
      queryClient.invalidateQueries({ queryKey: ["order", order.id] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
      toast.success("Pembayaran berhasil dikonfirmasi!");
      onPaymentConfirmed?.(updated);
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Gagal mengonfirmasi pembayaran."
      );
    } finally {
      setConfirming(false);
    }
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Nomor Virtual Account disalin.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Tidak dapat menyalin nomor secara otomatis.");
    }
  };

  if (order.paymentMethod === "qris") {
    return (
      <div className="space-y-3">
        <MockQrisPayment
          totalAmount={order.totalCents}
          hideActionButton
          onScanComplete={handleConfirmPayment}
        />
      </div>
    );
  }

  const instructions = order.paymentInstructions;
  const isVa =
    order.paymentMethod === "bca_va" ||
    order.paymentMethod === "mandiri_va" ||
    order.paymentMethod === "bni_va" ||
    order.paymentMethod === "bri_va";

  const countdown = formatCountdown(expiresAt, nowMs);

  return (
    <Card className="border-amber-200 bg-amber-50/40">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <CardTitle className="text-base flex items-center gap-2 text-slate-900">
            {isVa ? (
              <Building2 className="h-5 w-5 text-teal-600" />
            ) : order.paymentMethod === "gopay" ? (
              <Wallet className="h-5 w-5 text-teal-600" />
            ) : (
              <CreditCard className="h-5 w-5 text-teal-600" />
            )}
            Selesaikan Pembayaran ({METHOD_LABELS[order.paymentMethod]})
          </CardTitle>
          <Badge
            variant="outline"
            className="bg-amber-100 text-amber-800 border-amber-300 gap-1"
          >
            <Clock className="h-3 w-3" />
            Batas bayar: {countdown}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="flex items-center justify-between rounded-lg bg-white border p-3.5">
          <span className="text-sm text-slate-600">Total Tagihan</span>
          <span className="text-lg font-bold text-teal-700">
            {formatPrice(order.totalCents)}
          </span>
        </div>

        {isVa && instructions?.accountNumber && (
          <div className="rounded-lg bg-white border p-3.5 space-y-1.5">
            <p className="text-xs text-slate-500">
              Nomor Virtual Account {instructions.bankName}
            </p>
            <div className="flex items-center justify-between gap-2">
              <code className="text-lg font-bold tracking-wider text-slate-900">
                {instructions.accountNumber}
              </code>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleCopy(instructions.accountNumber!)}
                className="gap-1.5"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-green-600" />
                    Disalin
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Salin
                  </>
                )}
              </Button>
            </div>
          </div>
        )}

        {!isVa && instructions?.referenceCode && (
          <div className="rounded-lg bg-white border p-3.5 flex items-center justify-between">
            <span className="text-xs text-slate-500">Kode Referensi</span>
            <code className="text-sm font-bold text-slate-900">
              {instructions.referenceCode}
            </code>
          </div>
        )}

        {instructions?.instructions && instructions.instructions.length > 0 && (
          <div className="space-y-1.5 text-xs text-slate-600">
            <p className="font-semibold text-slate-800">Cara Pembayaran:</p>
            <ol className="list-decimal list-inside space-y-1">
              {instructions.instructions.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </div>
        )}

        {isSimulationEnabled ? (
          <Button
            type="button"
            onClick={handleConfirmPayment}
            disabled={confirming}
            className="w-full bg-teal-600 hover:bg-teal-700 text-white"
          >
            {confirming
              ? "Memproses Konfirmasi..."
              : isVa
                ? "Simulasikan Pembayaran Lunas"
                : "Konfirmasi Pembayaran"}
          </Button>
        ) : (
          <p className="text-xs text-slate-500 text-center">
            Menunggu verifikasi pembayaran otomatis dari penyedia pembayaran.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
