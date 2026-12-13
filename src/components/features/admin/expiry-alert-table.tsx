"use client";

import Link from "next/link";
import { AlertTriangle, Clock } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useInventoryBatchesQuery } from "@/hooks/queries/use-admin-inventory";
import { useAdminProductsQuery } from "@/hooks/queries/use-admin-products";
import { formatDate } from "@/lib/utils/datetime";

export function ExpiryAlertTable() {
  const { data: batches = [], isLoading: batchesLoading } =
    useInventoryBatchesQuery({ status: "active" });
  const { data: products = [], isLoading: productsLoading } =
    useAdminProductsQuery();

  const now = new Date();
  const sevenDaysFromNow = new Date(now.getTime() + 7 * 86_400_000);

  const productMap = new Map(products.map((p) => [p.id, p]));

  const sorted = [...batches]
    .filter((b) => b.status === "active" && b.quantityAvailable > 0)
    .sort(
      (a, b) =>
        new Date(a.expiresAt).getTime() - new Date(b.expiresAt).getTime()
    )
    .slice(0, 10);

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-orange-500" />
            Peringatan Kedaluwarsa
          </CardTitle>
          <CardDescription>
            Batch inventaris aktif diurutkan berdasarkan tanggal kedaluwarsa terdekat
          </CardDescription>
        </div>
        <Link href="/admin/inventory">
          <Button variant="outline" size="sm">
            Kelola
          </Button>
        </Link>
      </CardHeader>
      <CardContent>
        {batchesLoading || productsLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-9 w-full" />
            ))}
          </div>
        ) : sorted.length === 0 ? (
          <p className="text-sm text-slate-500">
            Tidak ada batch aktif yang memiliki stok.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-slate-500">
                  <th className="pb-2 pr-4 font-medium">Produk</th>
                  <th className="pb-2 pr-4 font-medium">Batch</th>
                  <th className="pb-2 pr-4 font-medium">Jml</th>
                  <th className="pb-2 pr-4 font-medium">Kedaluwarsa</th>
                  <th className="pb-2 pr-4 font-medium">Status</th>
                  <th className="pb-2 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {sorted.map((batch) => {
                  const product = productMap.get(batch.productId);
                  const expiresAt = new Date(batch.expiresAt);
                  const isExpired = expiresAt <= now;
                  const isExpiringSoon =
                    !isExpired && expiresAt < sevenDaysFromNow;

                  return (
                    <tr key={batch.id} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-4 font-medium">
                        {product?.name ?? batch.productId}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-xs text-slate-500">
                        {batch.batchCode}
                      </td>
                      <td className="py-2.5 pr-4">{batch.quantityAvailable}</td>
                      <td className="py-2.5 pr-4">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3 text-slate-400" />
                          {formatDate(batch.expiresAt)}
                        </span>
                      </td>
                      <td className="py-2.5 pr-4">
                        {isExpired ? (
                          <Badge className="bg-red-100 text-red-800 border-0">
                            Kedaluwarsa
                          </Badge>
                        ) : isExpiringSoon ? (
                          <Badge className="bg-orange-100 text-orange-800 border-0">
                            Segera Kedaluwarsa
                          </Badge>
                        ) : (
                          <Badge className="bg-green-100 text-green-800 border-0">
                            OK
                          </Badge>
                        )}
                      </td>
                      <td className="py-2.5 text-right">
                        <Link
                          href={`/admin/inventory?productId=${encodeURIComponent(batch.productId)}`}
                        >
                          <Button variant="ghost" size="sm" className="h-7 text-xs">
                            Kelola
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
