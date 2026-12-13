"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  MapPin,
  Plus,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import { AddressForm } from "@/components/features/checkout/address-form";
import { CheckoutStepper } from "@/components/features/checkout/checkout-stepper";
import { DeliverySlotPicker } from "@/components/features/checkout/delivery-slot-picker";
import { MapPicker } from "@/components/features/checkout/map-picker";
import { OrderReview } from "@/components/features/checkout/order-review";
import { PaymentStep } from "@/components/features/checkout/payment-step";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import {
  useAddressesQuery,
  useSaveAddressMutation,
} from "@/hooks/queries/use-account-queries";
import { SELLER_LOCATION } from "@/lib/constants/seller";
import { SHIPPING_RATES } from "@/lib/constants/shipping";
import {
  evaluateColdChain,
  type ColdChainEvaluation,
} from "@/lib/domain/cold-chain";
import { DeliveryAddressSchema } from "@/lib/schemas/checkout";
import { formatPrice } from "@/lib/utils/currency";
import { haversineDistanceKm } from "@/lib/utils/distance";
import { OrderServiceError } from "@/services/interfaces/order-service";
import { getOrderService } from "@/services/order.service";
import { useAuthStore } from "@/store/auth-store";
import { useCartStore } from "@/store/cart-store";
import { useCheckoutStore } from "@/store/checkout-store";
import type { SavedAddress, ShippingMethod } from "@/types/domain";

export const LAST_GUEST_ORDER_STORAGE_KEY = "coldfresh-last-guest-order";

const SHIPPING_METHOD_ORDER: ShippingMethod[] = [
  "standard",
  "express",
  "priority_cold",
];

const SAFEST_METHOD_PRIORITY: ShippingMethod[] = [
  "priority_cold",
  "express",
  "standard",
];

export default function CheckoutPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { items, promoCode, clearCart } = useCartStore();
  const { isAuthenticated, user } = useAuthStore();
  const {
    step,
    setStep,
    shippingMethod,
    setShippingMethod,
    deliverySlot,
    deliveryAddress,
    paymentMethod,
    setDeliveryAddress,
    reset: resetCheckout,
  } = useCheckoutStore();

  const addressesQuery = useAddressesQuery(
    isAuthenticated ? user?.id : undefined
  );
  const saveAddressMutation = useSaveAddressMutation(user?.id);

  const [submitting, setSubmitting] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [selectedAddressId, setSelectedAddressId] = useState<string | "new">(
    "new"
  );
  const [saveToAddressBook, setSaveToAddressBook] = useState(false);
  const [addressLabel, setAddressLabel] = useState("Rumah");
  const hasAutoFilledRef = useRef(false);

  const savedAddresses = useMemo(
    () => addressesQuery.data ?? [],
    [addressesQuery.data]
  );

  // Auto-fill default saved address once when form is empty
  useEffect(() => {
    if (
      !isAuthenticated ||
      hasAutoFilledRef.current ||
      savedAddresses.length === 0
    ) {
      return;
    }

    const isFormEmpty =
      deliveryAddress.fullName.trim() === "" &&
      deliveryAddress.street.trim() === "";

    if (!isFormEmpty) {
      hasAutoFilledRef.current = true;
      return;
    }

    const defaultAddr =
      savedAddresses.find((a) => a.isDefault) ?? savedAddresses[0];
    if (defaultAddr) {
      hasAutoFilledRef.current = true;
      setSelectedAddressId(defaultAddr.id);
      setDeliveryAddress({
        fullName: defaultAddr.fullName,
        phone: defaultAddr.phone,
        street: defaultAddr.street,
        city: defaultAddr.city,
        state: defaultAddr.state,
        zip: defaultAddr.zip,
        lat: defaultAddr.lat,
        lng: defaultAddr.lng,
      });
    }
  }, [
    isAuthenticated,
    savedAddresses,
    deliveryAddress.fullName,
    deliveryAddress.street,
    setDeliveryAddress,
  ]);

  // Calculate distance between buyer and seller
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

  const coldEvalItems = useMemo(
    () =>
      items.map((item) => ({
        unitWeightGrams: item.unitWeightGrams,
        qty: item.qty,
        temperatureRequirement: item.temperatureRequirement,
      })),
    [items]
  );

  const coldEvaluations = useMemo(() => {
    const map = {} as Record<ShippingMethod, ColdChainEvaluation>;
    for (const method of SHIPPING_METHOD_ORDER) {
      map[method] = evaluateColdChain({
        items: coldEvalItems,
        method,
        distanceKm,
      });
    }
    return map;
  }, [coldEvalItems, distanceKm]);

  const anyShippingAllowed = SHIPPING_METHOD_ORDER.some(
    (m) => coldEvaluations[m].isAllowed
  );
  const currentColdEval = coldEvaluations[shippingMethod];

  // Auto-select safest valid shipping method if the selected one becomes disallowed
  useEffect(() => {
    if (!currentColdEval.isAllowed) {
      const safestValid = SAFEST_METHOD_PRIORITY.find(
        (m) => coldEvaluations[m].isAllowed
      );
      if (safestValid && safestValid !== shippingMethod) {
        setShippingMethod(safestValid);
      }
    }
  }, [currentColdEval.isAllowed, coldEvaluations, shippingMethod, setShippingMethod]);

  // Scroll to the top of the page whenever the checkout step changes.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [step]);

  if (items.length === 0 && !isRedirecting) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <Truck className="h-16 w-16 mx-auto text-slate-300 mb-4" />
        <h1 className="text-2xl font-bold mb-2">Tidak ada yang dipesan</h1>
        <p className="text-slate-500 mb-4">
          Tambahkan barang ke keranjang terlebih dahulu.
        </p>
        <Button
          onClick={() => router.push("/products")}
          className="bg-teal-600 hover:bg-teal-700"
        >
          Lihat Produk
        </Button>
      </main>
    );
  }

  const addressParse = DeliveryAddressSchema.safeParse(deliveryAddress);
  const addressErrors: Record<string, string> = {};
  if (!addressParse.success) {
    for (const issue of addressParse.error.issues) {
      const key = String(issue.path[0] ?? "");
      if (key && !addressErrors[key]) {
        addressErrors[key] = issue.message;
      }
    }
  }

  const canProceedToStep2 =
    addressParse.success && anyShippingAllowed && currentColdEval.isAllowed;

  const canProceedToStep3 = Boolean(deliverySlot);

  const handleSelectSavedAddress = (addr: SavedAddress) => {
    setSelectedAddressId(addr.id);
    setSaveToAddressBook(false);
    setDeliveryAddress({
      fullName: addr.fullName,
      phone: addr.phone,
      street: addr.street,
      city: addr.city,
      state: addr.state,
      zip: addr.zip,
      lat: addr.lat,
      lng: addr.lng,
    });
  };

  const handleUseNewAddress = () => {
    setSelectedAddressId("new");
    setDeliveryAddress({
      fullName: "",
      phone: "",
      street: "",
      city: "",
      state: "",
      zip: "",
      lat: undefined,
      lng: undefined,
    });
  };

  const handlePlaceOrder = async () => {
    if (!deliverySlot || !paymentMethod) {
      if (!paymentMethod) {
        toast.error("Silakan pilih metode pembayaran");
      }
      return;
    }

    const validatedAddress = DeliveryAddressSchema.safeParse(deliveryAddress);
    if (!validatedAddress.success) {
      toast.error(
        validatedAddress.error.issues[0]?.message ??
          "Data alamat pengiriman belum valid."
      );
      setStep(1);
      return;
    }

    setSubmitError(null);
    setSubmitting(true);
    try {
      const orderService = getOrderService();
      const result = await orderService.place({
        items: items.map((item) => ({
          productId: item.productId,
          qty: item.qty,
        })),
        shippingMethod,
        paymentMethod,
        deliverySlotId: deliverySlot.id,
        deliveryAddress: validatedAddress.data,
        promoCode,
      });

      if (isAuthenticated && user && saveToAddressBook) {
        try {
          await saveAddressMutation.mutateAsync({
            label: addressLabel.trim() || "Rumah",
            ...validatedAddress.data,
            isDefault: savedAddresses.length === 0,
          });
        } catch {
          toast.warning(
            "Pesanan berhasil dibuat, namun gagal menyimpan alamat ke Buku Alamat."
          );
        }
      }

      const targetUrl = result.guestToken
        ? `/orders/${result.order.id}?token=${encodeURIComponent(result.guestToken)}`
        : `/orders/${result.order.id}`;

      if (result.guestToken && typeof window !== "undefined") {
        try {
          window.sessionStorage.setItem(
            LAST_GUEST_ORDER_STORAGE_KEY,
            targetUrl
          );
        } catch {
          // Ignore storage issues in restricted browsers
        }
      }

      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["admin"] });

      setIsRedirecting(true);
      toast.success("Pesanan dibuat! Silakan selesaikan pembayaran.");
      router.push(targetUrl);
      clearCart();
      resetCheckout();
    } catch (error) {
      if (error instanceof OrderServiceError) {
        setSubmitError(error.message);
        toast.error(error.message);
      } else {
        const msg =
          error instanceof Error
            ? error.message
            : "Gagal membuat pesanan. Silakan coba lagi.";
        setSubmitError(msg);
        toast.error(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 md:px-6 lg:px-8 space-y-8">
      <h1 className="text-2xl font-bold text-slate-900">Pembayaran</h1>

      <CheckoutStepper currentStep={step} />

      <div className="bg-white rounded-xl border p-6">
        {/* Step 1: Address + Address Book + Map + Cold-Chain Guard */}
        {step === 1 && (
          <div className="space-y-6">
            {isAuthenticated && savedAddresses.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-800">
                    Pilih dari Buku Alamat
                  </h2>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleUseNewAddress}
                    className="h-8 text-xs text-teal-700"
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" />
                    Alamat Baru
                  </Button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {savedAddresses.map((addr) => {
                    const isSelected = selectedAddressId === addr.id;
                    return (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => handleSelectSavedAddress(addr)}
                        className={`text-left rounded-xl border p-3.5 transition-all cursor-pointer ${
                          isSelected
                            ? "border-teal-600 bg-teal-50/70 ring-1 ring-teal-600/20"
                            : "border-slate-200 hover:border-slate-300 bg-white"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-semibold text-sm text-slate-900 flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-teal-600" />
                            {addr.label}
                          </span>
                          {addr.isDefault && (
                            <Badge className="bg-teal-600 text-white border-0 text-[10px]">
                              Utama
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs font-medium text-slate-700">
                          {addr.fullName} &bull; {addr.phone}
                        </p>
                        <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">
                          {addr.street}, {addr.city} {addr.zip}
                        </p>
                      </button>
                    );
                  })}
                </div>
                <Separator />
              </div>
            )}

            {/* Address Form */}
            <AddressForm errors={addressErrors} />

            {/* Save to Address Book option for logged-in users */}
            {isAuthenticated && (
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="save-to-address-book"
                    checked={saveToAddressBook}
                    onCheckedChange={(checked) =>
                      setSaveToAddressBook(Boolean(checked))
                    }
                  />
                  <Label
                    htmlFor="save-to-address-book"
                    className="text-sm font-medium text-slate-700 cursor-pointer"
                  >
                    Simpan alamat ini ke Buku Alamat
                  </Label>
                </div>
                {saveToAddressBook && (
                  <div className="space-y-1.5 pl-6">
                    <Label
                      htmlFor="save-address-label"
                      className="text-xs text-slate-600"
                    >
                      Label Alamat (opsional)
                    </Label>
                    <Input
                      id="save-address-label"
                      value={addressLabel}
                      onChange={(e) => setAddressLabel(e.target.value)}
                      placeholder="Contoh: Rumah, Kantor, Apartemen"
                      className="max-w-xs bg-white"
                    />
                  </div>
                )}
              </div>
            )}

            <div className="space-y-2">
              <MapPicker
                lat={deliveryAddress.lat}
                lng={deliveryAddress.lng}
                onSelect={(lat, lng) => setDeliveryAddress({ lat, lng })}
              />
              {(deliveryAddress.lat == null || deliveryAddress.lng == null) && (
                <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
                  Klik peta atau tekan tombol &ldquo;Gunakan lokasi saat ini&rdquo;
                  untuk menentukan koordinat pengiriman Anda.
                </p>
              )}
            </div>

            {/* Distance Info */}
            {distanceKm > 0 && (
              <div className="p-3 bg-blue-50 rounded-lg border border-blue-200 text-sm">
                <p className="font-medium text-blue-800">
                  📍 Jarak dari {SELLER_LOCATION.label}:{" "}
                  <strong>{distanceKm.toFixed(1)} km</strong>
                </p>
              </div>
            )}

            {!anyShippingAllowed && (
              <div
                role="alert"
                className="p-4 bg-red-50 rounded-lg border border-red-200 flex items-start gap-3"
              >
                <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
                <div className="text-sm text-red-800 space-y-1">
                  <p className="font-semibold">
                    Jarak melebihi batas jangkauan rantai dingin (maks. 50 km)
                  </p>
                  <p className="text-xs text-red-700">
                    Keranjang Anda berisi produk beku dengan batas pengiriman
                    maksimal 50 km dari gudang kami ({distanceKm.toFixed(1)} km
                    terdeteksi). Pilih lokasi pengiriman lebih dekat untuk
                    melanjutkan.
                  </p>
                </div>
              </div>
            )}

            <Separator />

            {/* Shipping Method Selection */}
            <h2 className="text-lg font-semibold text-slate-900">
              Pilih Metode Pengiriman
            </h2>
            <RadioGroup
              value={shippingMethod}
              onValueChange={(val) => {
                const method = val as ShippingMethod;
                if (coldEvaluations[method].isAllowed) {
                  setShippingMethod(method);
                }
              }}
              className="space-y-3"
            >
              {SHIPPING_METHOD_ORDER.map((method) => {
                const rate = SHIPPING_RATES[method];
                const evalResult = coldEvaluations[method];
                const isDisabled = !evalResult.isAllowed;
                const isSelected = shippingMethod === method;

                return (
                  <div
                    key={method}
                    aria-disabled={isDisabled}
                    className={`flex items-start gap-3 rounded-lg border p-4 transition-colors ${
                      isDisabled
                        ? "border-slate-200 bg-slate-50 opacity-60 cursor-not-allowed"
                        : isSelected
                          ? "border-teal-600 bg-teal-50 cursor-pointer"
                          : "hover:border-slate-300 cursor-pointer"
                    }`}
                    onClick={() => {
                      if (!isDisabled) {
                        setShippingMethod(method);
                      }
                    }}
                  >
                    <RadioGroupItem
                      value={method}
                      id={method}
                      disabled={isDisabled}
                      className="mt-0.5"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Label
                          htmlFor={method}
                          className={`text-sm font-medium ${
                            isDisabled ? "cursor-not-allowed" : "cursor-pointer"
                          }`}
                        >
                          {rate.label}
                        </Label>
                        {evalResult.isAllowed && (
                          <Badge
                            variant="outline"
                            className={`text-[10px] ${
                              evalResult.status.variant === "safe"
                                ? "border-green-300 text-green-700 bg-green-50"
                                : evalResult.status.variant === "warning"
                                  ? "border-amber-300 text-amber-700 bg-amber-50"
                                  : "border-red-300 text-red-700 bg-red-50"
                            }`}
                          >
                            Margin ~{evalResult.safetyMarginMinutes} mnt (
                            {evalResult.status.label})
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {rate.description}
                      </p>
                      <p className="text-xs text-slate-500">
                        {rate.estimatedDays} • Batas produk beku{" "}
                        {rate.maxFrozenRadiusKm} km
                      </p>
                      {distanceKm > 0 && evalResult.isAllowed && (
                        <p className="text-xs text-teal-600 mt-0.5">
                          Termasuk biaya jarak {distanceKm.toFixed(1)} km
                        </p>
                      )}
                      {isDisabled && evalResult.blockReason && (
                        <p className="text-xs text-red-600 font-medium mt-1">
                          {evalResult.blockReason}
                        </p>
                      )}
                    </div>
                    <span className="font-semibold text-teal-700">
                      {formatPrice(evalResult.shippingCents)}
                    </span>
                  </div>
                );
              })}
            </RadioGroup>

            <div className="flex justify-end">
              <Button
                onClick={() => setStep(2)}
                disabled={!canProceedToStep2}
                className="bg-teal-600 hover:bg-teal-700"
              >
                Lanjutkan
                <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 2: Delivery Slot Only */}
        {step === 2 && (
          <div className="space-y-8">
            <DeliverySlotPicker />

            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setStep(1)}>
                <ArrowLeft className="h-4 w-4 mr-1" />
                Kembali
              </Button>
              <Button
                onClick={() => setStep(3)}
                disabled={!canProceedToStep3}
                className="bg-teal-600 hover:bg-teal-700"
              >
                Tinjau Pesanan
                <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Review */}
        {step === 3 && (
          <div className="space-y-6">
            <OrderReview />

            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setStep(2)}>
                <ArrowLeft className="h-4 w-4 mr-1" />
                Kembali
              </Button>
              <Button
                onClick={() => setStep(4)}
                disabled={!currentColdEval.isAllowed}
                className="bg-teal-600 hover:bg-teal-700"
              >
                Buat Pesanan
                <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 4: Payment Selection & FEFO-First Placement */}
        {step === 4 && (
          <div className="space-y-6">
            {submitError && (
              <div
                role="alert"
                className="p-4 bg-red-50 rounded-lg border border-red-200 flex items-start gap-3"
              >
                <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
                <div className="text-sm text-red-800">
                  <p className="font-semibold">Tidak dapat memproses pesanan</p>
                  <p className="text-xs text-red-700 mt-0.5">{submitError}</p>
                </div>
              </div>
            )}

            <PaymentStep />

            <div className="flex justify-between">
              <Button
                variant="outline"
                onClick={() => setStep(3)}
                disabled={submitting}
              >
                <ArrowLeft className="h-4 w-4 mr-1" />
                Kembali
              </Button>
              <Button
                onClick={handlePlaceOrder}
                disabled={submitting || !paymentMethod}
                className="bg-teal-600 hover:bg-teal-700"
              >
                {submitting ? (
                  "Memproses Pesanan..."
                ) : (
                  <>
                    <Check className="h-4 w-4 mr-1" />
                    Konfirmasi &amp; Bayar
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
