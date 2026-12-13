import "server-only";

import { DEFAULT_FILTERS } from "@/lib/constants/filters";
import {
  assertSupabaseConfigIfActive,
  getDataSource,
  type DataSourceMode,
} from "@/lib/supabase/config";
import { MockProductRepository } from "@/services/adapters/mock/product.repository.mock";
import {
  queryActiveCategories,
  queryBestSellerProducts,
  queryCatalogProducts,
  queryProductBySlug,
} from "@/services/server/supabase-queries";
import type { CatalogFilters, Category, Product } from "@/types/domain";

export type { DataSourceMode };

export function getServerDataSource(): DataSourceMode {
  return getDataSource();
}

export interface ServerCatalogData {
  products: Product[];
  categories: Category[];
  bestSellers: Product[];
  dataSource: DataSourceMode;
}

export async function getServerCatalogData(
  filters: CatalogFilters = DEFAULT_FILTERS
): Promise<ServerCatalogData> {
  const dataSource = getServerDataSource();

  if (dataSource === "supabase") {
    assertSupabaseConfigIfActive();
    const [products, categories, bestSellers] = await Promise.all([
      queryCatalogProducts(filters),
      queryActiveCategories(),
      queryBestSellerProducts(8),
    ]);

    return {
      products,
      categories,
      bestSellers,
      dataSource,
    };
  }

  const repo = new MockProductRepository();
  const [products, categories, bestSellers] = await Promise.all([
    repo.list(filters),
    repo.categories(),
    repo.listBestSellers(8),
  ]);

  return {
    products,
    categories,
    bestSellers,
    dataSource,
  };
}

export async function getServerProductBySlug(
  slug: string
): Promise<Product | null> {
  const dataSource = getServerDataSource();

  if (dataSource === "supabase") {
    assertSupabaseConfigIfActive();
    return queryProductBySlug(slug);
  }

  const repo = new MockProductRepository();
  return repo.bySlug(slug);
}
