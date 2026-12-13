"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DeliveryAddressSchema } from "@/lib/schemas/checkout";
import { useCheckoutStore } from "@/store/checkout-store";

type AddressField = "fullName" | "phone" | "street" | "city" | "state" | "zip";

interface AddressFormProps {
  errors?: Partial<Record<AddressField | "lat" | "lng", string>>;
  showAllErrors?: boolean;
}

export function AddressForm({ errors, showAllErrors = false }: AddressFormProps) {
  const { deliveryAddress, setDeliveryAddress } = useCheckoutStore();
  const [touched, setTouched] = useState<Partial<Record<AddressField, boolean>>>({});

  const getFieldError = (field: AddressField): string | undefined => {
    if (errors?.[field]) return errors[field];
    if (!showAllErrors && !touched[field]) return undefined;
    const result = DeliveryAddressSchema.shape[field].safeParse(
      deliveryAddress[field] ?? ""
    );
    return result.success ? undefined : result.error.issues[0]?.message;
  };

  const handleBlur = (field: AddressField) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const fullNameError = getFieldError("fullName");
  const phoneError = getFieldError("phone");
  const streetError = getFieldError("street");
  const cityError = getFieldError("city");
  const stateError = getFieldError("state");
  const zipError = getFieldError("zip");

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-slate-900">Alamat Pengiriman</h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="fullName">Nama Lengkap</Label>
          <Input
            id="fullName"
            value={deliveryAddress.fullName}
            onChange={(e) => setDeliveryAddress({ fullName: e.target.value })}
            onBlur={() => handleBlur("fullName")}
            placeholder="Sari Wulandari"
            aria-invalid={Boolean(fullNameError)}
          />
          {fullNameError && (
            <p className="text-xs text-red-600">{fullNameError}</p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="phone">Telepon</Label>
          <Input
            id="phone"
            value={deliveryAddress.phone}
            onChange={(e) => setDeliveryAddress({ phone: e.target.value })}
            onBlur={() => handleBlur("phone")}
            placeholder="081234567890"
            aria-invalid={Boolean(phoneError)}
          />
          {phoneError && <p className="text-xs text-red-600">{phoneError}</p>}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="street">Alamat Jalan</Label>
        <Input
          id="street"
          value={deliveryAddress.street}
          onChange={(e) => setDeliveryAddress({ street: e.target.value })}
          onBlur={() => handleBlur("street")}
          placeholder="Jl. Sudirman No. 123"
          aria-invalid={Boolean(streetError)}
        />
        {streetError && <p className="text-xs text-red-600">{streetError}</p>}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="city">Kota</Label>
          <Input
            id="city"
            value={deliveryAddress.city}
            onChange={(e) => setDeliveryAddress({ city: e.target.value })}
            onBlur={() => handleBlur("city")}
            placeholder="Jakarta Selatan"
            aria-invalid={Boolean(cityError)}
          />
          {cityError && <p className="text-xs text-red-600">{cityError}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="state">Provinsi</Label>
          <Input
            id="state"
            value={deliveryAddress.state}
            onChange={(e) => setDeliveryAddress({ state: e.target.value })}
            onBlur={() => handleBlur("state")}
            placeholder="DKI Jakarta"
            aria-invalid={Boolean(stateError)}
          />
          {stateError && <p className="text-xs text-red-600">{stateError}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="zip">Kode Pos</Label>
          <Input
            id="zip"
            value={deliveryAddress.zip}
            onChange={(e) => setDeliveryAddress({ zip: e.target.value })}
            onBlur={() => handleBlur("zip")}
            placeholder="12190"
            maxLength={5}
            aria-invalid={Boolean(zipError)}
          />
          {zipError && <p className="text-xs text-red-600">{zipError}</p>}
        </div>
      </div>
    </div>
  );
}
