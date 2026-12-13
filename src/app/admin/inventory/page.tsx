"use client";

import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Clock,
  MapPin,
  Plus,
  ShieldAlert,
  Thermometer,
  Trash2,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ReceiveBatchDialog } from "@/components/features/admin/receive-batch-dialog";
import { AdjustBatchDialog } from "@/components/features/admin/adjust-batch-dialog";
import { useInventoryBatchesQuery } from "@/hooks/queries/use-admin-inventory";
import { useAdminProductsQuery } from "@/hooks/queries/use-admin-products";
import { formatDate } from "@/lib/utils/datetime";
import type { InventoryBatch } from "@/types/domain";

type InventoryViewFilter =
  | "all"
  | "expired"
  | "expiring_7d"
  | "quarantined"
  | "written_off";

function AdminInventoryContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlProductId = searchParams.get("productId") ?? "all";

  const [selectedProductId, setSelectedProductId] =
    useState<string>(urlProductId);
  const [viewFilter, setViewFilter] = useState<InventoryViewFilter>("all");
  const [receiveOpen, setReceiveOpen] = useState(false);
  const [editingBatch, setEditingBatch] = useState<InventoryBatch | null>(null);

  // Keep local state in sync when navigating from /admin/products?productId=...
  const effectiveProductId =
    urlProductId !== "all" ? urlProductId : selectedProductId;

  const { data: batches = [], isLoading: batchesLoading } =
    useInventoryBatchesQuery();
  const { data: products = [], isLoading: productsLoading } =
    useAdminProductsQuery();

  const productMap = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );

  const productScopedBatches = useMemo(() => {
    if (!effectiveProductId || effectiveProductId === "all") return batches;
    return batches.filter((b) => b.productId === effectiveProductId);
  }, [batches, effectiveProductId]);

  const now = new Date();
  const nowMs = now.getTime();
  const sevenDaysMs = nowMs + 7 * 86_400_000;
  const thirtyDaysMs = nowMs + 30 * 86_400_000;

  const stats = useMemo(() => {
    let expired = 0;
    let expiring7d = 0;
    let quarantined = 0;
    let writtenOff = 0;
    let sellableUnits = 0;

    for (const batch of productScopedBatches) {
      const expMs = new Date(batch.expiresAt).getTime();
      if (batch.status === "written_off") {
        writtenOff += 1;
        continue;
      }
      if (batch.status === "quarantined") {
        quarantined += 1;
        continue;
      }
      if (expMs <= nowMs) {
        if (batch.quantityAvailable > 0) expired += 1;
      } else {
        sellableUnits += batch.quantityAvailable;
        if (expMs <= sevenDaysMs && batch.quantityAvailable > 0) {
          expiring7d += 1;
        }
      }
    }

    return { expired, expiring7d, quarantined, writtenOff, sellableUnits };
  }, [productScopedBatches, nowMs, sevenDaysMs]);

  const filteredBatches = useMemo(() => {
    return productScopedBatches.filter((batch) => {
      const expMs = new Date(batch.expiresAt).getTime();
      switch (viewFilter) {
        case "expired":
          return (
            batch.status !== "written_off" &&
            expMs <= nowMs &&
            batch.quantityAvailable > 0
          );
        case "expiring_7d":
          return (
            batch.status === "active" &&
            expMs > nowMs &&
            expMs <= sevenDaysMs &&
            batch.quantityAvailable > 0
          );
        case "quarantined":
          return batch.status === "quarantined";
        case "written_off":
          return batch.status === "written_off";
        case "all":
        default:
          return true;
      }
    });
  }, [productScopedBatches, viewFilter, nowMs, sevenDaysMs]);

  const handleProductFilterChange = (value: string) => {
    setSelectedProductId(value);
    if (value === "all") {
      router.replace("/admin/inventory");
    } else {
      router.replace(`/admin/inventory?productId=${encodeURIComponent(value)}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Inventaris Batch Cold-Chain
          </h1>
          <p className="text-sm text-slate-500">
            {productScopedBatches.length} batch &middot; {stats.sellableUnits}{" "}
            unit siap jual (FEFO aktif)
          </p>
        </div>
        <Button
          onClick={() => setReceiveOpen(true)}
          className="bg-teal-600 hover:bg-teal-700 gap-1.5"
        >
          <Plus className="h-4 w-4" />
          Terima Batch Baru
        </Button>
      </div>

      {/* Summary badges & product filter */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex gap-2 flex-wrap">
          {stats.expired > 0 && (
            <Badge className="bg-red-100 text-red-800 border-0 py-1 px-3 text-sm">
              <AlertTriangle className="h-3.5 w-3.5 mr-1" />
              {stats.expired} kedaluwarsa
            </Badge>
          )}
          {stats.expiring7d > 0 && (
            <Badge className="bg-orange-100 text-orange-800 border-0 py-1 px-3 text-sm">
              <Clock className="h-3.5 w-3.5 mr-1" />
              {stats.expiring7d} &lt; 7 hari
            </Badge>
          )}
          {stats.quarantined > 0 && (
            <Badge className="bg-amber-100 text-amber-800 border-0 py-1 px-3 text-sm">
              <ShieldAlert className="h-3.5 w-3.5 mr-1" />
              {stats.quarantined} dikarantina
            </Badge>
          )}
          {stats.writtenOff > 0 && (
            <Badge className="bg-slate-200 text-slate-700 border-0 py-1 px-3 text-sm">
              <Trash2 className="h-3.5 w-3.5 mr-1" />
              {stats.writtenOff} write-off
            </Badge>
          )}
        </div>

        <div className="w-full sm:w-64">
          <Select
            value={effectiveProductId}
            onValueChange={handleProductFilterChange}
          >
            <SelectTrigger className="w-full bg-white">
              <SelectValue placeholder="Filter Produk" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Produk</SelectItem>
              {products.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Status filter pills */}
      <div className="flex gap-2 flex-wrap">
        {(
          [
            { key: "all", label: `Semua (${productScopedBatches.length})` },
            { key: "expired", label: `Kedaluwarsa (${stats.expired})` },
            { key: "expiring_7d", label: `< 7 Hari (${stats.expiring7d})` },
            {
              key: "quarantined",
              label: `Dikarantina (${stats.quarantined})`,
            },
            { key: "written_off", label: `Write-Off (${stats.writtenOff})` },
          ] as const
        ).map((tab) => (
          <Button
            key={tab.key}
            size="sm"
            variant={viewFilter === tab.key ? "default" : "outline"}
            onClick={() => setViewFilter(tab.key)}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {/* Inventory table */}
      <Card>
        <CardContent className="p-0">
          {batchesLoading || productsLoading ? (
            <div className="p-4 space-y-3">
              {Array.from({ length: 5 }).map((_, index) => (
                <Skeleton key={index} className="h-12 w-full" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-slate-500">
                    <th className="px-4 py-3 font-medium">Produk</th>
                    <th className="px-4 py-3 font-medium">Kode Batch</th>
                    <th className="px-4 py-3 font-medium">Jml</th>
                    <th className="px-4 py-3 font-medium">Diterima</th>
                    <th className="px-4 py-3 font-medium">Kedaluwarsa</th>
                    <th className="px-4 py-3 font-medium">Suhu (°C)</th>
                    <th className="px-4 py-3 font-medium">Lokasi</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredBatches.map((batch) => {
                    const product = productMap.get(batch.productId);
                    const expiresMs = new Date(batch.expiresAt).getTime();
                    const isExpired =
                      batch.status !== "written_off" && expiresMs <= nowMs;
                    const isExpiringSoon =
                      batch.status === "active" &&
                      !isExpired &&
                      expiresMs <= sevenDaysMs;
                    const isExpiring30d =
                      batch.status === "active" &&
                      !isExpired &&
                      !isExpiringSoon &&
                      expiresMs <= thirtyDaysMs;

                    return (
                      <tr
                        key={batch.id}
                        className={`hover:bg-slate-50 ${
                          isExpired && batch.quantityAvailable > 0
                            ? "bg-red-50/50"
                            : ""
                        }`}
                      >
                        <td className="px-4 py-3">
                          <p className="font-medium">
                            {product?.name ?? batch.productId}
                          </p>
                          {batch.statusReason && (
                            <p className="text-xs text-slate-400">
                              {batch.statusReason}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-500">
                          {batch.batchCode}
                        </td>
                        <td className="px-4 py-3">
                          {batch.quantityAvailable === 0 ? (
                            <span className="text-red-500 font-medium">0</span>
                          ) : batch.quantityAvailable <= 5 ? (
                            <span className="text-orange-600 font-medium">
                              {batch.quantityAvailable}
                            </span>
                          ) : (
                            batch.quantityAvailable
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {formatDate(batch.receivedAt)}
                        </td>
                        <td className="px-4 py-3">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3 text-slate-400" />
                            {formatDate(batch.expiresAt)}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="flex items-center gap-1">
                            <Thermometer className="h-3 w-3 text-blue-400" />
                            {batch.storageTempC}°C
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="flex items-center gap-1 text-slate-600">
                            <MapPin className="h-3 w-3 text-slate-400" />
                            {batch.warehouseLocation}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {batch.status === "written_off" ? (
                            <Badge className="bg-slate-200 text-slate-700 border-0">
                              Write-Off
                            </Badge>
                          ) : batch.status === "quarantined" ? (
                            <Badge className="bg-amber-100 text-amber-800 border-0">
                              Dikarantina
                            </Badge>
                          ) : isExpired ? (
                            <Badge className="bg-red-100 text-red-800 border-0">
                              Kedaluwarsa
                            </Badge>
                          ) : isExpiringSoon ? (
                            <Badge className="bg-orange-100 text-orange-800 border-0">
                              &lt; 7 hari
                            </Badge>
                          ) : isExpiring30d ? (
                            <Badge className="bg-yellow-100 text-yellow-800 border-0">
                              &lt; 30 hari
                            </Badge>
                          ) : (
                            <Badge className="bg-green-100 text-green-800 border-0">
                              Aktif
                            </Badge>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Button
                            size="sm"
                            variant={
                              isExpired && batch.quantityAvailable > 0
                                ? "destructive"
                                : "outline"
                            }
                            onClick={() => setEditingBatch(batch)}
                          >
                            {isExpired && batch.quantityAvailable > 0
                              ? "Musnahkan"
                              : batch.status === "written_off"
                                ? "Detail"
                                : "Kelola"}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {!batchesLoading && filteredBatches.length === 0 && (
            <p className="text-center text-slate-400 py-8">
              Tidak ada batch pada filter ini.
            </p>
          )}
        </CardContent>
      </Card>

      <ReceiveBatchDialog
        open={receiveOpen}
        onOpenChange={setReceiveOpen}
        products={products}
        defaultProductId={
          effectiveProductId !== "all" ? effectiveProductId : undefined
        }
      />

      <AdjustBatchDialog
        open={Boolean(editingBatch)}
        onOpenChange={(isOpen) => {
          if (!isOpen) setEditingBatch(null);
        }}
        batch={editingBatch}
        productName={
          editingBatch ? productMap.get(editingBatch.productId)?.name : undefined
        }
      />
    </div>
  );
}

export default function AdminInventoryPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-64 w-full" />
        </div>
      }
    >
      <AdminInventoryContent />
    </Suspense>
  );
}
