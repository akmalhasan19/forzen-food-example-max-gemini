"use client";

import { useState } from "react";
import Link from "next/link";
import { Pencil, Plus, Power, Search, Warehouse } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductFormDialog } from "@/components/features/admin/product-form-dialog";
import {
  useAdminProductsQuery,
  useToggleProductActiveMutation,
} from "@/hooks/queries/use-admin-products";
import { useCategoriesQuery } from "@/hooks/queries/use-categories-query";
import { useInventoryQuery } from "@/hooks/queries/use-inventory-query";
import { formatCurrency } from "@/lib/utils/currency";
import { formatWeight } from "@/lib/utils/weight";
import type { Product } from "@/types/domain";
import { toast } from "sonner";

export default function AdminProductsPage() {
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const { data: products = [], isLoading } = useAdminProductsQuery(search);
  const { data: categories = [] } = useCategoriesQuery();
  const { data: inventorySnapshot = {} } = useInventoryQuery();
  const toggleActiveMutation = useToggleProductActiveMutation();

  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  const handleCreate = () => {
    setEditingProduct(null);
    setDialogOpen(true);
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setDialogOpen(true);
  };

  const handleToggleActive = async (product: Product) => {
    const nextState = !product.isActive;
    try {
      await toggleActiveMutation.mutateAsync({
        id: product.id,
        isActive: nextState,
      });
      toast.success(
        `Produk "${product.name}" ${nextState ? "diaktifkan" : "dinonaktifkan"}`
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Gagal mengubah status produk"
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Produk</h1>
          <p className="text-sm text-slate-500">
            {products.length} total produk
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap w-full sm:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Cari produk..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Button
            onClick={handleCreate}
            className="bg-teal-600 hover:bg-teal-700 gap-1.5"
          >
            <Plus className="h-4 w-4" />
            Tambah Produk
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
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
                    <th className="px-4 py-3 font-medium">Kategori</th>
                    <th className="px-4 py-3 font-medium">Harga</th>
                    <th className="px-4 py-3 font-medium">Berat</th>
                    <th className="px-4 py-3 font-medium">Stok</th>
                    <th className="px-4 py-3 font-medium">Suhu</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {products.map((product) => {
                    const liveStock =
                      inventorySnapshot[product.id] ??
                      product.inventoryAvailable;

                    return (
                      <tr key={product.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <div>
                            <p className="font-medium">{product.name}</p>
                            <p className="text-xs text-slate-400">
                              {product.slug}
                            </p>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {categoryMap.get(product.categoryId) ??
                            product.categoryId}
                        </td>
                        <td className="px-4 py-3 font-medium">
                          {formatCurrency(product.priceCents)}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {formatWeight(product.weightGrams)}
                        </td>
                        <td className="px-4 py-3">
                          {liveStock === 0 ? (
                            <Badge className="bg-red-100 text-red-800 border-0">
                              Stok Habis
                            </Badge>
                          ) : liveStock <= 10 ? (
                            <Badge className="bg-orange-100 text-orange-800 border-0">
                              Sedikit ({liveStock})
                            </Badge>
                          ) : (
                            <Badge className="bg-green-100 text-green-800 border-0">
                              {liveStock}
                            </Badge>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            variant="outline"
                            className="capitalize text-xs"
                          >
                            {product.temperatureRequirement}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          {product.isActive ? (
                            <Badge className="bg-green-100 text-green-800 border-0">
                              Aktif
                            </Badge>
                          ) : (
                            <Badge className="bg-slate-100 text-slate-600 border-0">
                              Nonaktif
                            </Badge>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEdit(product)}
                              title="Edit Produk"
                            >
                              <Pencil className="h-3.5 w-3.5 mr-1" />
                              Edit
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={toggleActiveMutation.isPending}
                              onClick={() => handleToggleActive(product)}
                              title={
                                product.isActive
                                  ? "Nonaktifkan Produk"
                                  : "Aktifkan Produk"
                              }
                            >
                              <Power className="h-3.5 w-3.5 mr-1" />
                              {product.isActive ? "Nonaktifkan" : "Aktifkan"}
                            </Button>
                            <Link
                              href={`/admin/inventory?productId=${encodeURIComponent(product.id)}`}
                            >
                              <Button variant="outline" size="sm">
                                <Warehouse className="h-3.5 w-3.5 mr-1" />
                                Kelola Batch
                              </Button>
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {!isLoading && products.length === 0 && (
            <p className="text-center text-slate-400 py-8">
              Tidak ada produk yang sesuai pencarian.
            </p>
          )}
        </CardContent>
      </Card>

      <ProductFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        product={editingProduct}
        categories={categories}
      />
    </div>
  );
}
