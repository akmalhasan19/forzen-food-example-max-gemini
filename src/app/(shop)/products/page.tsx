import { Suspense } from "react";
import { Metadata } from "next";
import { ShopMain } from "@/components/features/catalog/shop-main";
import { getServerCatalogData } from "@/services/server/catalog.server";

export const metadata: Metadata = {
  title: "Shop | ColdFresh",
  description:
    "Jelajahi makanan beku premium — dari daging segar, seafood pilihan, hingga sayuran dan olahan siap masak.",
};

export default async function ProductsPage() {
  const { products, categories, bestSellers } = await getServerCatalogData();

  return (
    <main className="pt-0">
      <Suspense fallback={<div className="pt-32 px-8 text-sm text-slate-500">Memuat katalog...</div>}>
        <ShopMain
          products={products}
          categories={categories}
          bestSellers={bestSellers}
        />
      </Suspense>
    </main>
  );
}
