"use client";

import { useMemo } from "react";
import { AlertTriangle } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { SELLER_LOCATION } from "@/lib/constants/seller";
import { SHIPPING_RATES } from "@/lib/constants/shipping";
import { evaluateColdChain } from "@/lib/domain/cold-chain";
import { formatPrice } from "@/lib/utils/currency";
import { haversineDistanceKm } from "@/lib/utils/distance";
import { formatWeight } from "@/lib/utils/weight";
import { useCartStore } from "@/store/cart-store";
import { useCheckoutStore } from "@/store/checkout-store";

export function OrderReview() {
  const { items, subtotalCents, totalWeightGrams } = useCartStore();
  const { shippingMethod, deliverySlot, deliveryAddress } = useCheckoutStore();

  const rate = SHIPPING_RATES[shippingMethod];

  const distanceKm = useMemo(() => {
    if (deliveryAddress.lat != null && deliveryAddress.lng != null) {
      return haversineDistanceKm(
        SELLER_LOCATION.lat,
        SELLER_LOCATION.lng,
        deliveryAddress.lat,
        deliveryAddress.lng
      );
    }
    return 0;
  }, [deliveryAddress.lat, deliveryAddress.lng]);

  const coldEval = useMemo(
    () =>
      evaluateColdChain({
        items: items.map((item) => ({
          unitWeightGrams: item.unitWeightGrams,
          qty: item.qty,
          temperatureRequirement: item.temperatureRequirement,
        })),
        method: shippingMethod,
        distanceKm,
      }),
    [items, shippingMethod, distanceKm]
  );

  const shipping = coldEval.shippingCents;
  const total = subtotalCents() + shipping;

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold text-slate-900">Tinjauan Pesanan</h3>

      {/* Items */}
      <div className="space-y-3">
        <h4 className="text-sm font-medium text-slate-700">
          Barang ({items.length})
        </h4>
        {items.map((item) => (
          <div key={item.productId} className="flex justify-between text-sm">
            <span className="text-slate-600">
              {item.name} × {item.qty}
            </span>
            <span className="font-medium">
              {formatPrice(item.unitPriceCents * item.qty)}
            </span>
          </div>
        ))}
      </div>

      <Separator />

      {/* Shipping */}
      <div className="space-y-2">
        <h4 className="text-sm font-medium text-slate-700">Pengiriman</h4>
        <div className="text-sm text-slate-600">
          <p>
            {rate.label} — {rate.estimatedDays}
          </p>
          <p>Total berat: {formatWeight(totalWeightGrams())}</p>
          {distanceKm > 0 && <p>Jarak pengiriman: {distanceKm.toFixed(1)} km</p>}
        </div>
      </div>

      {/* Delivery Slot */}
      {deliverySlot && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-slate-700">
            Jadwal Pengiriman
          </h4>
          <p className="text-sm text-slate-600">
            {new Date(deliverySlot.startTime).toLocaleString("id-ID", {
              weekday: "short",
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
            })}{" "}
            -{" "}
            {new Date(deliverySlot.endTime).toLocaleTimeString("id-ID", {
              hour: "numeric",
              minute: "2-digit",
            })}
          </p>
        </div>
      )}

      {/* Address */}
      <div className="space-y-2">
        <h4 className="text-sm font-medium text-slate-700">Alamat Pengiriman</h4>
        <div className="text-sm text-slate-600">
          <p>{deliveryAddress.fullName}</p>
          <p>{deliveryAddress.street}</p>
          <p>
            {deliveryAddress.city}, {deliveryAddress.state} {deliveryAddress.zip}
          </p>
          <p>{deliveryAddress.phone}</p>
        </div>
      </div>

      {/* Cold Chain */}
      {!coldEval.isAllowed ? (
        <div className="p-3 bg-red-50 rounded-lg border border-red-200 text-sm flex items-start gap-2.5">
          <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-red-800">
              Peringatan Jangkauan Rantai Dingin
            </p>
            <p className="text-red-700 text-xs mt-0.5">
              {coldEval.blockReason}
            </p>
          </div>
        </div>
      ) : (
        <div className="p-3 bg-cyan-50 rounded-lg border border-cyan-200 text-sm">
          <p className="font-medium text-cyan-800">Estimasi Rantai Dingin</p>
          <p className="text-cyan-600">
            Estimasi transit ~{coldEval.transitMinutes} menit • Margin aman: ~
            {coldEval.safetyMarginMinutes} menit •{" "}
            <span
              className={
                coldEval.status.variant === "safe"
                  ? "text-green-600 font-semibold"
                  : coldEval.status.variant === "warning"
                    ? "text-amber-600 font-semibold"
                    : "text-red-600 font-semibold"
              }
            >
              {coldEval.status.label}
            </span>
          </p>
        </div>
      )}

      <Separator />

      {/* Totals */}
      <div className="space-y-2 text-sm">
        <div className="flex justify-between text-slate-600">
          <span>Subtotal</span>
          <span>{formatPrice(subtotalCents())}</span>
        </div>
        <div className="flex justify-between text-slate-600">
          <span>Ongkir ({rate.label})</span>
          <span>{formatPrice(shipping)}</span>
        </div>
        <Separator />
        <div className="flex justify-between font-bold text-lg text-slate-900">
          <span>Total</span>
          <span>{formatPrice(total)}</span>
        </div>
      </div>
    </div>
  );
}
