import { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getServerCatalogData,
  getServerDataSource,
  getServerProductBySlug,
} from "@/services/server/catalog.server";
import { buildMetadata } from "@/lib/seo/metadata";
import { productOgDescription } from "@/lib/seo/og";
import { ProductDetailClient } from "./product-detail-client";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getServerProductBySlug(slug);
  if (!product) {
    return {
      title: "Detail Produk",
    };
  }
  return buildMetadata({
    title: product.name,
    description: productOgDescription(product),
    path: `/products/${slug}`,
    image: product.imageUrl,
  });
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const dataSource = getServerDataSource();
  const [product, catalog] = await Promise.all([
    getServerProductBySlug(slug),
    getServerCatalogData(),
  ]);

  if (!product && dataSource === "supabase") {
    notFound();
  }

  return (
    <ProductDetailClient
      initialProduct={product}
      slug={slug}
      categories={catalog.categories}
      allProducts={catalog.products}
    />
  );
}
