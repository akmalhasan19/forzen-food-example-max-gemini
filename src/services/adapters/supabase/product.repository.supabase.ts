import type {
  CreateProductInput,
  IProductService,
  UpdateProductInput,
} from "@/services/interfaces/product-service";
import type { CatalogFilters, Category, Product } from "@/types/domain";
import { ApiHttpError, apiFetch } from "./http-client";

export class SupabaseProductRepository implements IProductService {
  async list(filters: CatalogFilters): Promise<Product[]> {
    const params = new URLSearchParams();
    if (filters.query?.trim()) {
      params.set("q", filters.query.trim());
    }
    if (filters.categoryIds.length > 0) {
      params.set("categoryIds", filters.categoryIds.join(","));
    }
    if (filters.minPriceCents !== undefined) {
      params.set("minPriceCents", String(filters.minPriceCents));
    }
    if (filters.maxPriceCents !== undefined) {
      params.set("maxPriceCents", String(filters.maxPriceCents));
    }
    if (filters.temperature && filters.temperature.length > 0) {
      params.set("temp", filters.temperature.join(","));
    }
    if (filters.dietTags && filters.dietTags.length > 0) {
      params.set("diet", filters.dietTags.join(","));
    }
    if (filters.inStockOnly) {
      params.set("inStock", "1");
    }
    if (filters.sortBy) {
      params.set("sort", filters.sortBy);
    }

    const qs = params.toString();
    return apiFetch<Product[]>(`/api/products${qs ? `?${qs}` : ""}`);
  }

  async listBestSellers(limit: number = 8): Promise<Product[]> {
    return apiFetch<Product[]>(`/api/products/best-sellers?limit=${limit}`);
  }

  async listAllForAdmin(search?: string): Promise<Product[]> {
    const qs = search?.trim()
      ? `?search=${encodeURIComponent(search.trim())}`
      : "";
    return apiFetch<Product[]>(`/api/admin/products${qs}`);
  }

  async bySlug(slug: string): Promise<Product | null> {
    try {
      return await apiFetch<Product>(
        `/api/products/${encodeURIComponent(slug)}`
      );
    } catch (err) {
      if (err instanceof ApiHttpError && err.status === 404) {
        return null;
      }
      throw err;
    }
  }

  async byId(id: string): Promise<Product | null> {
    const items = await this.byIds([id]);
    return items[0] ?? null;
  }

  async byIds(ids: string[]): Promise<Product[]> {
    if (ids.length === 0) return [];
    const qs = encodeURIComponent(ids.join(","));
    return apiFetch<Product[]>(`/api/products?ids=${qs}`);
  }

  async categories(): Promise<Category[]> {
    return apiFetch<Category[]>("/api/categories");
  }

  async inventorySnapshot(): Promise<Record<string, number>> {
    return apiFetch<Record<string, number>>("/api/inventory/snapshot");
  }

  async search(query: string, limit: number = 6): Promise<Product[]> {
    const trimmed = query.trim();
    if (!trimmed) return [];
    return apiFetch<Product[]>(
      `/api/products/search?q=${encodeURIComponent(trimmed)}&limit=${limit}`
    );
  }

  async create(input: CreateProductInput): Promise<Product> {
    return apiFetch<Product>("/api/admin/products", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  async update(id: string, input: UpdateProductInput): Promise<Product> {
    return apiFetch<Product>(`/api/admin/products/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    });
  }

  async setActive(id: string, isActive: boolean): Promise<Product> {
    return this.update(id, { isActive });
  }
}
