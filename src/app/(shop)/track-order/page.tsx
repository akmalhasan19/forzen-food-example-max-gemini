"use client";

import { Suspense, useState, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Clock,
  MapPin,
  Package,
  Search,
  Snowflake,
  Truck,
  AlertCircle,
} from "lucide-react";
import { OrderStatusStepper } from "@/components/features/orders/order-status-stepper";
import { SHIPPING_RATES } from "@/lib/constants/shipping";
import { isSupabaseMode } from "@/lib/supabase/config";
import { formatPrice } from "@/lib/utils/currency";
import { formatDate, formatTimeRange } from "@/lib/utils/datetime";
import { readMockDb } from "@/services/adapters/mock/mock-db";
import type { PublicOrderTrackingDTO } from "@/app/api/orders/track/route";

const SAMPLE_ORDERS = [
  { id: "order-002", hint: "Dalam Pengiriman" },
  { id: "order-003", hint: "Dibayar" },
  { id: "order-001", hint: "Terkirim" },
];

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("id") ?? "";
  const [orderIdInput, setOrderIdInput] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tracked, setTracked] = useState<PublicOrderTrackingDTO | null>(null);

  const performLookup = useCallback(async (rawId: string) => {
    const cleaned = rawId.replace(/^#/, "").trim();
    if (!cleaned) {
      setError("Masukkan nomor pesanan Anda terlebih dahulu.");
      setTracked(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // In browser mock mode, check local browser MockDB first so newly created guest/customer orders are found immediately
      if (!isSupabaseMode() && typeof window !== "undefined") {
        const localDb = readMockDb();
        const found = localDb.orders.find(
          (o) => o.id.toLowerCase() === cleaned.toLowerCase()
        );
        if (found) {
          setTracked({
            id: found.id,
            status: found.status,
            shippingMethod: found.shippingMethod,
            subtotalCents: found.subtotalCents,
            shippingCents: found.shippingCents,
            discountCents: found.discountCents,
            totalCents: found.totalCents,
            distanceKm: found.distanceKm,
            deliverySlotStart: found.deliverySlotStart,
            deliverySlotEnd: found.deliverySlotEnd,
            meltingEstimateMinutes: found.meltingEstimateMinutes,
            recipientFirstName:
              found.deliveryAddress?.fullName?.trim().split(/\s+/)[0] ||
              "Pelanggan",
            destinationCity: found.deliveryAddress?.city || "Indonesia",
            items: found.items.map((item) => ({
              id: item.id,
              name: item.productNameSnapshot,
              quantity: item.quantity,
              imageUrl: item.productImageSnapshot,
              slug: item.productSlugSnapshot,
              lineTotalCents: item.lineTotalCents,
            })),
            createdAt: found.createdAt,
            updatedAt: found.updatedAt,
          });
          setLoading(false);
          return;
        }
      }

      const res = await fetch(
        `/api/orders/track?id=${encodeURIComponent(cleaned)}`
      );
      const body = await res.json();
      if (!res.ok || !body?.data) {
        setTracked(null);
        setError(
          body?.error?.message ??
            `Pesanan "${cleaned}" tidak ditemukan. Periksa kembali nomor pesanan Anda.`
        );
        return;
      }
      setTracked(body.data as PublicOrderTrackingDTO);
    } catch {
      setTracked(null);
      setError("Gagal memuat status pesanan. Silakan coba beberapa saat lagi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialQuery) {
      void performLookup(initialQuery);
    }
  }, [initialQuery, performLookup]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void performLookup(orderIdInput);
  };

  return (
    <main className="min-h-[80vh] bg-[#F8FAF5] pt-28 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center space-y-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E2F0DB] px-3.5 py-1 text-xs font-semibold text-[#225429]">
            <Truck className="h-3.5 w-3.5" />
            Pelacakan Rantai Dingin
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#162019]">
            Lacak Pesanan Anda
          </h1>
          <p className="text-sm sm:text-base text-[#56645A] max-w-xl mx-auto">
            Pantau status pengemasan, suhu rantai dingin, dan estimasi kedatangan
            pesanan bahan segar Anda secara langsung.
          </p>
        </div>

        {/* Search Card */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-[24px] p-5 sm:p-6 shadow-[0_8px_30px_rgba(24,52,29,0.06)] border border-[#E9EFE6] space-y-4"
        >
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-[#7D8C81] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={orderIdInput}
                onChange={(e) => setOrderIdInput(e.target.value)}
                placeholder="Masukkan nomor pesanan (contoh: order-002)"
                aria-label="Nomor pesanan"
                className="w-full h-12 pl-11 pr-4 rounded-full bg-[#F8FAF6] border border-[#DCE5D7] text-sm text-[#162019] placeholder:text-[#8A988E] focus:outline-none focus:border-[#225429] focus:bg-white transition-colors"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="h-12 px-7 rounded-full bg-[#225429] hover:bg-[#193F1E] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 shrink-0"
            >
              {loading ? "Mencari..." : "Lacak Pesanan"}
              {!loading && <ArrowRight className="h-4 w-4" />}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-[#647368]">
            <span>Coba contoh pesanan:</span>
            {SAMPLE_ORDERS.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => {
                  setOrderIdInput(sample.id);
                  void performLookup(sample.id);
                }}
                className="rounded-full bg-[#EFF5EC] hover:bg-[#E2F0DB] text-[#225429] px-3 py-1 font-medium transition-colors cursor-pointer"
              >
                {sample.id} ({sample.hint})
              </button>
            ))}
          </div>
        </form>

        {/* Error */}
        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50/80 p-4 flex items-start gap-3 text-sm text-red-800"
          >
            <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Pesanan tidak ditemukan</p>
              <p className="text-red-700 text-xs mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {/* Result */}
        {tracked && (
          <div className="bg-white rounded-[24px] p-6 sm:p-8 shadow-[0_8px_30px_rgba(24,52,29,0.06)] border border-[#E9EFE6] space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EDF2EA] pb-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6A7A6E]">
                  Nomor Pesanan
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#162019] mt-0.5">
                  #{tracked.id.toUpperCase()}
                </h2>
                <p className="text-xs text-[#6A7A6E] mt-1">
                  Dibuat pada {formatDate(tracked.createdAt)} • Penerima:{" "}
                  <span className="font-medium text-[#162019]">
                    {tracked.recipientFirstName}
                  </span>
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-[#6A7A6E]">Total Pembayaran</p>
                <p className="font-display text-xl font-extrabold text-[#225429]">
                  {formatPrice(tracked.totalCents)}
                </p>
              </div>
            </div>

            {/* Status Stepper */}
            <div className="py-2">
              <OrderStatusStepper status={tracked.status} />
            </div>

            {/* Cold Chain & Delivery Info */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-2xl bg-[#F4F8F1] p-4 border border-[#E4EDE0]">
                <div className="flex items-center gap-2 text-[#225429] text-xs font-semibold mb-1">
                  <Clock className="h-4 w-4" />
                  Jadwal Pengiriman
                </div>
                <p className="text-sm font-bold text-[#162019]">
                  {formatDate(tracked.deliverySlotStart)}
                </p>
                <p className="text-xs text-[#5E6D62]">
                  {formatTimeRange(
                    tracked.deliverySlotStart,
                    tracked.deliverySlotEnd
                  )}
                </p>
              </div>

              <div className="rounded-2xl bg-[#F4F8F1] p-4 border border-[#E4EDE0]">
                <div className="flex items-center gap-2 text-[#225429] text-xs font-semibold mb-1">
                  <MapPin className="h-4 w-4" />
                  Tujuan &amp; Layanan
                </div>
                <p className="text-sm font-bold text-[#162019]">
                  {tracked.destinationCity}
                </p>
                <p className="text-xs text-[#5E6D62]">
                  {SHIPPING_RATES[tracked.shippingMethod]?.label ??
                    tracked.shippingMethod}
                </p>
              </div>

              <div className="rounded-2xl bg-[#F4F8F1] p-4 border border-[#E4EDE0]">
                <div className="flex items-center gap-2 text-[#225429] text-xs font-semibold mb-1">
                  <Snowflake className="h-4 w-4" />
                  Jaminan Rantai Dingin
                </div>
                <p className="text-sm font-bold text-[#162019]">
                  Margin ~{tracked.meltingEstimateMinutes} menit
                </p>
                <p className="text-xs text-[#5E6D62]">
                  Termal terinsulasi aman
                </p>
              </div>
            </div>

            {/* Items */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-[#162019] flex items-center gap-2">
                <Package className="h-4 w-4 text-[#225429]" />
                Rincian Produk ({tracked.items.length})
              </h3>
              <div className="divide-y divide-[#EFF3EC] rounded-2xl border border-[#EDF2EA] px-4">
                {tracked.items.map((item) => (
                  <div
                    key={item.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative h-12 w-12 rounded-xl overflow-hidden bg-[#F5F7F3] shrink-0">
                        <Image
                          src={item.imageUrl}
                          alt={item.name}
                          fill
                          sizes="48px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <Link
                          href={`/products/${item.slug}`}
                          className="text-sm font-semibold text-[#162019] hover:text-[#225429] line-clamp-1"
                        >
                          {item.name}
                        </Link>
                        <p className="text-xs text-[#6B7A6F]">
                          Jumlah: {item.quantity}
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-bold text-[#162019] shrink-0">
                      {formatPrice(item.lineTotalCents)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-[#647368]">
              <span>
                Ingin melihat riwayat lengkap akun Anda?{" "}
                <Link
                  href="/orders"
                  className="font-semibold text-[#225429] hover:underline"
                >
                  Buka Pesanan Saya
                </Link>
              </span>
              <Link
                href="/contact"
                className="font-semibold text-[#225429] hover:underline"
              >
                Butuh bantuan CS 24/7?
              </Link>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-[80vh] bg-[#F8FAF5] pt-28 pb-20 px-4 text-center text-sm text-[#56645A]">
          Memuat halaman pelacakan pesanan...
        </main>
      }
    >
      <TrackOrderContent />
    </Suspense>
  );
}
