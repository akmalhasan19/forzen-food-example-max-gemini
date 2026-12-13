"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { MapPicker } from "@/components/features/checkout/map-picker";
import { SaveAddressSchema } from "@/lib/schemas/checkout";
import { useSaveAddressMutation } from "@/hooks/queries/use-account-queries";
import type { SavedAddress } from "@/types/domain";

interface AddressBookDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profileId: string;
  initialAddress?: SavedAddress | null;
  defaultFullName?: string;
  defaultPhone?: string;
}

interface AddressFormState {
  label: string;
  fullName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  lat?: number;
  lng?: number;
  isDefault: boolean;
}

function AddressBookFormBody({
  profileId,
  initialAddress,
  defaultFullName = "",
  defaultPhone = "",
  onClose,
}: {
  profileId: string;
  initialAddress?: SavedAddress | null;
  defaultFullName?: string;
  defaultPhone?: string;
  onClose: () => void;
}) {
  const saveAddress = useSaveAddressMutation(profileId);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState<AddressFormState>(() =>
    initialAddress
      ? {
          label: initialAddress.label,
          fullName: initialAddress.fullName,
          phone: initialAddress.phone,
          street: initialAddress.street,
          city: initialAddress.city,
          state: initialAddress.state,
          zip: initialAddress.zip,
          lat: initialAddress.lat,
          lng: initialAddress.lng,
          isDefault: initialAddress.isDefault,
        }
      : {
          label: "Rumah",
          fullName: defaultFullName,
          phone: defaultPhone,
          street: "",
          city: "",
          state: "",
          zip: "",
          lat: -6.2088,
          lng: 106.8456,
          isDefault: false,
        }
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = SaveAddressSchema.safeParse({
      id: initialAddress?.id,
      label: form.label,
      fullName: form.fullName,
      phone: form.phone,
      street: form.street,
      city: form.city,
      state: form.state,
      zip: form.zip,
      lat: form.lat,
      lng: form.lng,
      isDefault: form.isDefault,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    try {
      await saveAddress.mutateAsync(parsed.data);
      toast.success(
        initialAddress
          ? "Alamat berhasil diperbarui."
          : "Alamat baru berhasil disimpan."
      );
      onClose();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal menyimpan alamat."
      );
    }
  };

  return (
    <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>
          {initialAddress ? "Edit Alamat" : "Tambah Alamat Baru"}
        </DialogTitle>
        <DialogDescription>
          Lengkapi alamat pengiriman Indonesia beserta titik koordinat peta
          untuk perhitungan rantai dingin.
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="addr-label">Label Alamat</Label>
            <Input
              id="addr-label"
              value={form.label}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, label: e.target.value }))
              }
              placeholder="Rumah / Kantor"
            />
            {errors.label && (
              <p className="text-xs text-red-600">{errors.label}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="addr-fullName">Nama Penerima</Label>
            <Input
              id="addr-fullName"
              value={form.fullName}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, fullName: e.target.value }))
              }
              placeholder="Sari Wulandari"
            />
            {errors.fullName && (
              <p className="text-xs text-red-600">{errors.fullName}</p>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="addr-phone">Nomor HP</Label>
          <Input
            id="addr-phone"
            value={form.phone}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, phone: e.target.value }))
            }
            placeholder="081234567890"
          />
          {errors.phone && (
            <p className="text-xs text-red-600">{errors.phone}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="addr-street">Alamat Jalan</Label>
          <Input
            id="addr-street"
            value={form.street}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, street: e.target.value }))
            }
            placeholder="Jl. Sudirman No. 123, RT 01/RW 02"
          />
          {errors.street && (
            <p className="text-xs text-red-600">{errors.street}</p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="addr-city">Kota/Kabupaten</Label>
            <Input
              id="addr-city"
              value={form.city}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, city: e.target.value }))
              }
              placeholder="Jakarta Selatan"
            />
            {errors.city && (
              <p className="text-xs text-red-600">{errors.city}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="addr-state">Provinsi</Label>
            <Input
              id="addr-state"
              value={form.state}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, state: e.target.value }))
              }
              placeholder="DKI Jakarta"
            />
            {errors.state && (
              <p className="text-xs text-red-600">{errors.state}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="addr-zip">Kode Pos</Label>
            <Input
              id="addr-zip"
              value={form.zip}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, zip: e.target.value }))
              }
              placeholder="12190"
              maxLength={5}
            />
            {errors.zip && (
              <p className="text-xs text-red-600">{errors.zip}</p>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <Label>Titik Lokasi Peta</Label>
          <MapPicker
            lat={form.lat}
            lng={form.lng}
            onSelect={(lat, lng) =>
              setForm((prev) => ({ ...prev, lat, lng }))
            }
          />
          {(errors.lat || errors.lng) && (
            <p className="text-xs text-red-600">{errors.lat || errors.lng}</p>
          )}
        </div>

        <div className="flex items-center gap-2 pt-1">
          <Checkbox
            id="addr-default"
            checked={form.isDefault}
            onCheckedChange={(checked) =>
              setForm((prev) => ({
                ...prev,
                isDefault: Boolean(checked),
              }))
            }
          />
          <Label htmlFor="addr-default" className="text-sm cursor-pointer">
            Jadikan alamat utama
          </Label>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button
            type="submit"
            disabled={saveAddress.isPending}
            className="bg-teal-600 hover:bg-teal-700 text-white"
          >
            {saveAddress.isPending ? "Menyimpan..." : "Simpan Alamat"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

export function AddressBookDialog({
  open,
  onOpenChange,
  profileId,
  initialAddress,
  defaultFullName = "",
  defaultPhone = "",
}: AddressBookDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <AddressBookFormBody
          key={initialAddress?.id ?? "new"}
          profileId={profileId}
          initialAddress={initialAddress}
          defaultFullName={defaultFullName}
          defaultPhone={defaultPhone}
          onClose={() => onOpenChange(false)}
        />
      )}
    </Dialog>
  );
}
