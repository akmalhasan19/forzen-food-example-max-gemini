"use client";

import { useState } from "react";
import { AlertTriangle } from "lucide-react";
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
import { useAdjustBatchMutation } from "@/hooks/queries/use-admin-inventory";
import { AdjustBatchSchema } from "@/lib/schemas/inventory";
import { formatDate } from "@/lib/utils/datetime";
import type { BatchStatus, InventoryBatch } from "@/types/domain";
import { toast } from "sonner";

type ActionMode = "opname" | "quarantined" | "active" | "written_off";

interface AdjustBatchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  batch: InventoryBatch | null;
  productName?: string;
}

function getInitialMode(batch: InventoryBatch): ActionMode {
  const isExpired = new Date(batch.expiresAt).getTime() <= Date.now();
  if (isExpired && batch.status !== "written_off") return "written_off";
  if (batch.status === "quarantined") return "active";
  return "opname";
}

function getInitialReason(batch: InventoryBatch): string {
  const isExpired = new Date(batch.expiresAt).getTime() <= Date.now();
  if (isExpired && batch.status !== "written_off") {
    return "Batch kedaluwarsa dimusnahkan sesuai standar rantai dingin";
  }
  return "";
}

function AdjustBatchBody({
  batch,
  productName,
  onClose,
}: {
  batch: InventoryBatch;
  productName?: string;
  onClose: () => void;
}) {
  const adjustMutation = useAdjustBatchMutation();

  const [mode, setMode] = useState<ActionMode>(() => getInitialMode(batch));
  const [quantity, setQuantity] = useState(() =>
    String(batch.quantityAvailable)
  );
  const [reason, setReason] = useState(() => getInitialReason(batch));
  const [errors, setErrors] = useState<Record<string, string>>({});

  const isFinalWrittenOff = batch.status === "written_off";
  const targetStatus: BatchStatus = mode === "opname" ? batch.status : mode;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isFinalWrittenOff) return;
    setErrors({});

    const parsedQty =
      targetStatus === "written_off"
        ? 0
        : quantity.trim() === ""
          ? Number.NaN
          : Number(quantity);

    const parsed = AdjustBatchSchema.safeParse({
      batchId: batch.id,
      status: targetStatus,
      quantityAvailable: parsedQty,
      reason,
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
      await adjustMutation.mutateAsync(parsed.data);
      const actionMessage =
        targetStatus === "written_off"
          ? `Batch ${batch.batchCode} dimusnahkan (write-off)`
          : targetStatus === "quarantined"
            ? `Batch ${batch.batchCode} dikarantina`
            : mode === "active"
              ? `Batch ${batch.batchCode} dipulihkan ke aktif`
              : `Stok batch ${batch.batchCode} diperbarui`;
      toast.success(actionMessage);
      onClose();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Gagal memperbarui batch"
      );
    }
  };

  return (
    <DialogContent className="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Kelola Batch {batch.batchCode}</DialogTitle>
        <DialogDescription>
          {productName ?? batch.productId} &middot; Kedaluwarsa{" "}
          {formatDate(batch.expiresAt)}
        </DialogDescription>
      </DialogHeader>

      {isFinalWrittenOff ? (
        <div className="space-y-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
            <p className="font-medium text-slate-900">
              Batch ini sudah berstatus Write-Off (Final)
            </p>
            <p className="mt-1">
              Alasan: {batch.statusReason || "Tidak ada catatan"}
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={onClose}>
              Tutup
            </Button>
          </DialogFooter>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Tindakan Batch</Label>
            <Select
              value={mode}
              onValueChange={(val) => setMode(val as ActionMode)}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="opname">
                  Stock Opname (Penyesuaian Jumlah)
                </SelectItem>
                {batch.status !== "quarantined" && (
                  <SelectItem value="quarantined">
                    Karantina Batch (Keluarkan dari stok jual)
                  </SelectItem>
                )}
                {batch.status === "quarantined" && (
                  <SelectItem value="active">
                    Pulihkan ke Status Aktif
                  </SelectItem>
                )}
                <SelectItem value="written_off">
                  Write-Off / Musnahkan (Final, stok menjadi 0)
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {targetStatus === "written_off" ? (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <p>
                Tindakan <strong>Write-Off</strong> bersifat permanen. Stok
                batch akan menjadi <strong>0</strong> dan batch tidak dapat
                diaktifkan kembali.
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label htmlFor="adjust-qty">Jumlah Stok Baru (unit)</Label>
              <Input
                id="adjust-qty"
                type="number"
                min={0}
                step={1}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
              {errors.quantityAvailable && (
                <p className="text-xs text-red-600">
                  {errors.quantityAvailable}
                </p>
              )}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="adjust-reason">Alasan Penyesuaian (Wajib)</Label>
            <textarea
              id="adjust-reason"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Mis. Kemasan bocor saat audit atau inspeksi kualitas..."
              className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
            />
            {errors.reason && (
              <p className="text-xs text-red-600">{errors.reason}</p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Batal
            </Button>
            <Button
              type="submit"
              disabled={adjustMutation.isPending}
              variant={
                targetStatus === "written_off" ? "destructive" : "default"
              }
              className={
                targetStatus === "written_off"
                  ? ""
                  : "bg-teal-600 hover:bg-teal-700"
              }
            >
              {adjustMutation.isPending
                ? "Menyimpan..."
                : "Terapkan Perubahan"}
            </Button>
          </DialogFooter>
        </form>
      )}
    </DialogContent>
  );
}

export function AdjustBatchDialog({
  open,
  onOpenChange,
  batch,
  productName,
}: AdjustBatchDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && batch && (
        <AdjustBatchBody
          key={batch.id}
          batch={batch}
          productName={productName}
          onClose={() => onOpenChange(false)}
        />
      )}
    </Dialog>
  );
}
