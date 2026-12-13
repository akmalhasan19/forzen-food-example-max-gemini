import { isAllowedProductImageUrl } from "@/lib/constants/media";
import type {
  CreateProductInput,
  IProductService,
  UpdateProductInput,
} from "@/services/interfaces/product-service";
import type {
  CatalogFilters,
  Category,
  InventoryBatch,
  Order,
  Product,
} from "@/types/domain";
import { mutateMockDb, readMockDb } from "./mock-db";

export function computeSellableInventory(
  batches: ReadonlyArray<InventoryBatch>,
  now: Date = new Date()
): Record<string, number> {
  const nowMs = now.getTime();
  const snapshot: Record<string, number> = {};

  for (const batch of batches) {
    if (batch.status !== "active" || batch.quantityAvailable <= 0) continue;
    const expiresMs = new Date(batch.expiresAt).getTime();
    if (!Number.isFinite(expiresMs) || expiresMs <= nowMs) continue;

    snapshot[batch.productId] =
      (snapshot[batch.productId] ?? 0) + batch.quantityAvailable;
  }

  return snapshot;
}

function enrichProductsWithStock(
  products: ReadonlyArray<Product>,
  snapshot: Record<string, number>
): Product[] {
  return products.map((product) => ({
    ...product,
    inventoryAvailable: snapshot[product.id] ?? 0,
  }));
}

function computeSoldUnitsByProduct(
  orders: ReadonlyArray<Order>
): Record<string, number> {
  const sold: Record<string, number> = {};
  for (const order of orders) {
    if (order.status === "cancelled") continue;
    for (const item of order.items) {
      sold[item.productId] = (sold[item.productId] ?? 0) + item.quantity;
    }
  }
  return sold;
}

export class MockProductRepository implements IProductService {
  private getEnrichedActiveProducts(): Product[] {
    const db = readMockDb();
    const snapshot = computeSellableInventory(db.batches);
    return enrichProductsWithStock(
      db.products.filter((p) => p.isActive),
      snapshot
    );
  }

  async list(filters: CatalogFilters): Promise<Product[]> {
    const db = readMockDb();
    const categoryNameById = new Map(
      db.categories.map((c) => [c.id, c.name.toLowerCase()])
    );
    let result = this.getEnrichedActiveProducts();

    const query = filters.query?.trim().toLowerCase();
    if (query) {
      result = result.filter((p) => {
        const catName = categoryNameById.get(p.categoryId) ?? "";
        return (
          p.name.toLowerCase().includes(query) ||
          p.description.toLowerCase().includes(query) ||
          catName.includes(query)
        );
      });
    }

    if (filters.categoryIds.length > 0) {
      result = result.filter((p) => filters.categoryIds.includes(p.categoryId));
    }

    if (filters.minPriceCents !== undefined) {
      result = result.filter((p) => p.priceCents >= filters.minPriceCents!);
    }
    if (filters.maxPriceCents !== undefined) {
      result = result.filter((p) => p.priceCents <= filters.maxPriceCents!);
    }

    if (filters.temperature && filters.temperature.length > 0) {
      result = result.filter((p) =>
        filters.temperature!.includes(p.temperatureRequirement)
      );
    }

    if (filters.dietTags && filters.dietTags.length > 0) {
      result = result.filter((p) =>
        filters.dietTags!.some((tag) => p.dietTags.includes(tag))
      );
    }

    if (filters.inStockOnly) {
      result = result.filter((p) => p.inventoryAvailable > 0);
    }

    switch (filters.sortBy) {
      case "price_asc":
        result.sort((a, b) => a.priceCents - b.priceCents);
        break;
      case "price_desc":
        result.sort((a, b) => b.priceCents - a.priceCents);
        break;
      case "newest":
        result.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        break;
      case "featured":
      default:
        result.sort((a, b) => {
          if (a.flashSaleEndsAt && !b.flashSaleEndsAt) return -1;
          if (!a.flashSaleEndsAt && b.flashSaleEndsAt) return 1;
          return b.inventoryAvailable - a.inventoryAvailable;
        });
        break;
    }

    return result;
  }

  async listBestSellers(limit: number = 8): Promise<Product[]> {
    const db = readMockDb();
    const snapshot = computeSellableInventory(db.batches);
    const active = enrichProductsWithStock(
      db.products.filter((p) => p.isActive),
      snapshot
    );
    const soldByProduct = computeSoldUnitsByProduct(db.orders);

    return active
      .sort((a, b) => {
        const soldDiff =
          (soldByProduct[b.id] ?? 0) - (soldByProduct[a.id] ?? 0);
        if (soldDiff !== 0) return soldDiff;
        if (a.flashSaleEndsAt && !b.flashSaleEndsAt) return -1;
        if (!a.flashSaleEndsAt && b.flashSaleEndsAt) return 1;
        return b.inventoryAvailable - a.inventoryAvailable;
      })
      .slice(0, limit);
  }

  async listAllForAdmin(search?: string): Promise<Product[]> {
    const db = readMockDb();
    const snapshot = computeSellableInventory(db.batches);
    let products = enrichProductsWithStock(db.products, snapshot);

    const trimmed = search?.trim().toLowerCase();
    if (trimmed) {
      products = products.filter(
        (p) =>
          p.name.toLowerCase().includes(trimmed) ||
          p.slug.toLowerCase().includes(trimmed) ||
          p.description.toLowerCase().includes(trimmed)
      );
    }

    return products.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async bySlug(slug: string): Promise<Product | null> {
    const products = this.getEnrichedActiveProducts();
    return products.find((p) => p.slug === slug) ?? null;
  }

  async byId(id: string): Promise<Product | null> {
    const products = this.getEnrichedActiveProducts();
    return products.find((p) => p.id === id) ?? null;
  }

  async byIds(ids: string[]): Promise<Product[]> {
    if (ids.length === 0) return [];
    const byIdMap = new Map(
      this.getEnrichedActiveProducts().map((p) => [p.id, p])
    );
    return ids
      .map((id) => byIdMap.get(id))
      .filter((p): p is Product => Boolean(p));
  }

  async categories(): Promise<Category[]> {
    const db = readMockDb();
    return db.categories.filter((c) => c.isActive);
  }

  async inventorySnapshot(): Promise<Record<string, number>> {
    const db = readMockDb();
    return computeSellableInventory(db.batches);
  }

  async search(query: string, limit: number = 6): Promise<Product[]> {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return [];

    const db = readMockDb();
    const categoryNameById = new Map(
      db.categories.map((c) => [c.id, c.name.toLowerCase()])
    );

    return this.getEnrichedActiveProducts()
      .filter((p) => {
        const catName = categoryNameById.get(p.categoryId) ?? "";
        return (
          p.name.toLowerCase().includes(trimmed) ||
          p.description.toLowerCase().includes(trimmed) ||
          catName.includes(trimmed)
        );
      })
      .slice(0, limit);
  }

  async create(input: CreateProductInput): Promise<Product> {
    return mutateMockDb((db) => {
      const normalizedSlug = input.slug.trim().toLowerCase();
      if (!normalizedSlug) {
        throw new Error("Slug produk wajib diisi");
      }

      if (db.products.some((p) => p.slug.toLowerCase() === normalizedSlug)) {
        throw new Error(`Slug "${normalizedSlug}" sudah digunakan produk lain`);
      }

      if (!db.categories.some((c) => c.id === input.categoryId)) {
        throw new Error("Kategori produk tidak ditemukan");
      }

      if (!isAllowedProductImageUrl(input.imageUrl)) {
        throw new Error(
          "URL gambar tidak diizinkan (gunakan gambar lokal /images/... atau domain yang diizinkan)"
        );
      }

      const product: Product = {
        id: `prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        categoryId: input.categoryId,
        name: input.name.trim(),
        slug: normalizedSlug,
        description: input.description.trim(),
        imageUrl: input.imageUrl.trim(),
        priceCents: input.priceCents,
        weightGrams: input.weightGrams,
        temperatureRequirement: input.temperatureRequirement,
        dietTags: [...input.dietTags],
        inventoryAvailable: 0,
        flashSaleEndsAt: null,
        isActive: input.isActive ?? true,
        createdAt: new Date().toISOString(),
      };

      db.products.push(product);
      return { ...product };
    });
  }

  async update(id: string, input: UpdateProductInput): Promise<Product> {
    return mutateMockDb((db) => {
      const index = db.products.findIndex((p) => p.id === id);
      if (index === -1) {
        throw new Error("Produk tidak ditemukan");
      }

      const existing = db.products[index];
      const nextSlug =
        input.slug !== undefined ? input.slug.trim().toLowerCase() : existing.slug;

      if (!nextSlug) {
        throw new Error("Slug produk wajib diisi");
      }

      if (
        db.products.some(
          (p) => p.id !== id && p.slug.toLowerCase() === nextSlug
        )
      ) {
        throw new Error(`Slug "${nextSlug}" sudah digunakan produk lain`);
      }

      if (
        input.categoryId !== undefined &&
        !db.categories.some((c) => c.id === input.categoryId)
      ) {
        throw new Error("Kategori produk tidak ditemukan");
      }

      if (
        input.imageUrl !== undefined &&
        !isAllowedProductImageUrl(input.imageUrl)
      ) {
        throw new Error(
          "URL gambar tidak diizinkan (gunakan gambar lokal /images/... atau domain yang diizinkan)"
        );
      }

      const updated: Product = {
        ...existing,
        categoryId: input.categoryId ?? existing.categoryId,
        name: input.name !== undefined ? input.name.trim() : existing.name,
        slug: nextSlug,
        description:
          input.description !== undefined
            ? input.description.trim()
            : existing.description,
        imageUrl:
          input.imageUrl !== undefined
            ? input.imageUrl.trim()
            : existing.imageUrl,
        priceCents: input.priceCents ?? existing.priceCents,
        weightGrams: input.weightGrams ?? existing.weightGrams,
        temperatureRequirement:
          input.temperatureRequirement ?? existing.temperatureRequirement,
        dietTags:
          input.dietTags !== undefined ? [...input.dietTags] : existing.dietTags,
        isActive: input.isActive ?? existing.isActive,
      };

      db.products[index] = updated;
      const snapshot = computeSellableInventory(db.batches);
      return {
        ...updated,
        inventoryAvailable: snapshot[updated.id] ?? 0,
      };
    });
  }

  async setActive(id: string, isActive: boolean): Promise<Product> {
    return this.update(id, { isActive });
  }
}
