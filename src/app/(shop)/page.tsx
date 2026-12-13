import { Metadata } from "next";
import { HomeInteractiveShowcase } from "@/components/features/catalog/home-interactive-showcase";
import { getServerCatalogData } from "@/services/server/catalog.server";

export const metadata: Metadata = {
  title: "Freshly | Fresh Food, Healthier You",
  description:
    "Dapatkan ikan, daging, sayuran, dan bahan makanan segar langsung dari sumbernya, kini lebih mudah dan cepat sampai di rumah!",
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
