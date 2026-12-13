import { Metadata } from "next";
import { HomeInteractiveShowcase } from "@/components/features/catalog/home-interactive-showcase";
import { getServerCatalogData } from "@/services/server/catalog.server";

export const metadata: Metadata = {
  title: "ColdFresh | Frozen Food Premium",
  description:
    "Belanja makanan beku berkualitas premium. Dari daging segar, seafood pilihan, hingga sayuran beku — semua diantar dengan rantai dingin.",
};

export default async function HomePage() {
  const { products, categories } = await getServerCatalogData();

  return (
    <HomeInteractiveShowcase
      initialProducts={products}
      categories={categories}
    />
  );
}
