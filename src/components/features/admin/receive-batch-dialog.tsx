"use client";

import { useState } from "react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useReceiveBatchMutation } from "@/hooks/queries/use-admin-inventory";
import { ReceiveBatchSchema } from "@/lib/schemas/inventory";
import type { Product } from "@/types/domain";
import { toast } from "sonner";

function defaultDateInDays(days: number): string {
  const date = new Date(Date.now() + days * 86_400_000);
  return date.toISOString().slice(0, 10);
}

function defaultTempForProduct(product?: Product): string {
  if (!product) return "-18";
  if (product.temperatureRequirement === "chilled") return "2";
  if (product.temperatureRequirement === "ambient") return "20";
  return "-18";
}

interface ReceiveBatchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  products: Product[];
  defaultProductId?: string;
}

function ReceiveBatchBody({
  products,
  defaultProductId,
  onClose,
}: {
  products: Product[];
  defaultProductId?: string;
  onClose: () => void;
}) {
  const receiveMutation = useReceiveBatchMutation();

  const initialProductId =
    defaultProductId && products.some((p) => p.id === defaultProductId)
      ? defaultProductId
      : (products[0]?.id ?? "");
  const initialProduct = products.find((p) => p.id === initialProductId);

  const [productId, setProductId] = useState(initialProductId);
  const [batchCode, setBatchCode] = useState(
    () => `CF-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`
  );
  const [quantity, setQuantity] = useState("25");
  const [expiresDate, setExpiresDate] = useState(() => defaultDateInDays(90));
  const [storageTempC, setStorageTempC] = useState(() =>
    defaultTempForProduct(initialProduct)
  );
  const [warehouseLocation, setWarehouseLocation] = useState("Freezer-A-01");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleProductChange = (nextId: string) => {
    setProductId(nextId);
    const product = products.find((p) => p.id === nextId);
    setStorageTempC(defaultTempForProduct(product));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const parsedQty = quantity.trim() === "" ? Number.NaN : Number(quantity);
    const parsedTemp =
      storageTempC.trim() === "" ? Number.NaN : Number(storageTempC);
    const expiresIso = expiresDate
      ? new Date(`${expiresDate}T23:59:59.000Z`).toISOString()
      : "";

    const parsed = ReceiveBatchSchema.safeParse({
      productId,
      batchCode,
      quantityAvailable: parsedQty,
      expiresAt: expiresIso,
      storageTempC: parsedTemp,
      warehouseLocation,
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

    try {
      const created = await receiveMutation.mutateAsync(parsed.data);
      toast.success(`Batch ${created.batchCode} berhasil diterima`);
      onClose();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Gagal menerima batch baru"
      );
    }
  };

  return (
    <DialogContent className="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Terima Batch Baru</DialogTitle>
        <DialogDescription>
          Catat penerimaan stok baru untuk alokasi FEFO (First Expired, First
          Out).
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label>Produk</Label>
          <Select value={productId} onValueChange={handleProductChange}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Pilih produk" />
            </SelectTrigger>
            <SelectContent>
              {products.map((product) => (
                <SelectItem key={product.id} value={product.id}>
                  {product.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.productId && (
            <p className="text-xs text-red-600">{errors.productId}</p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="batch-code">Kode Batch</Label>
            <Input
              id="batch-code"
              value={batchCode}
              onChange={(e) => setBatchCode(e.target.value)}
              placeholder="WSF-2026-002"
            />
            {errors.batchCode && (
              <p className="text-xs text-red-600">{errors.batchCode}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="batch-qty">Jumlah Diterima (unit)</Label>
            <Input
              id="batch-qty"
              type="number"
              min={1}
              step={1}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
            {errors.quantityAvailable && (
              <p className="text-xs text-red-600">{errors.quantityAvailable}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="batch-expiry">Tanggal Kedaluwarsa</Label>
            <Input
              id="batch-expiry"
              type="date"
              value={expiresDate}
              onChange={(e) => setExpiresDate(e.target.value)}
            />
            {errors.expiresAt && (
              <p className="text-xs text-red-600">{errors.expiresAt}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="batch-temp">Suhu (°C)</Label>
            <Input
              id="batch-temp"
              type="number"
              step="0.5"
              value={storageTempC}
              onChange={(e) => setStorageTempC(e.target.value)}
            />
            {errors.storageTempC && (
              <p className="text-xs text-red-600">{errors.storageTempC}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="batch-loc">Lokasi Rak</Label>
            <Input
              id="batch-loc"
              value={warehouseLocation}
              onChange={(e) => setWarehouseLocation(e.target.value)}
              placeholder="Freezer-A-01"
            />
            {errors.warehouseLocation && (
              <p className="text-xs text-red-600">{errors.warehouseLocation}</p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button
            type="submit"
            disabled={receiveMutation.isPending}
            className="bg-teal-600 hover:bg-teal-700"
          >
            {receiveMutation.isPending ? "Menyimpan..." : "Simpan Batch"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

export function ReceiveBatchDialog({
  open,
  onOpenChange,
  products,
  defaultProductId,
}: ReceiveBatchDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <ReceiveBatchBody
          key={defaultProductId ?? "default"}
          products={products}
          defaultProductId={defaultProductId}
          onClose={() => onOpenChange(false)}
        />
      )}
    </Dialog>
  );
}
