import type {
  CatalogFilters,
  Category,
  DietTag,
  Product,
  TemperatureRequirement,
} from "@/types/domain";

export interface CreateProductInput {
  categoryId: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  priceCents: number;
  weightGrams: number;
  temperatureRequirement: TemperatureRequirement;
  dietTags: DietTag[];
  isActive?: boolean;
}

export type UpdateProductInput = Partial<CreateProductInput>;

export interface IProductService {
  list(filters: CatalogFilters): Promise<Product[]>;
  listBestSellers(limit?: number): Promise<Product[]>;
  listAllForAdmin(search?: string): Promise<Product[]>;
  bySlug(slug: string): Promise<Product | null>;
  byId(id: string): Promise<Product | null>;
  byIds(ids: string[]): Promise<Product[]>;
  categories(): Promise<Category[]>;
  inventorySnapshot(): Promise<Record<string, number>>;
  search(query: string, limit?: number): Promise<Product[]>;
  create(input: CreateProductInput): Promise<Product>;
  update(id: string, input: UpdateProductInput): Promise<Product>;
  setActive(id: string, isActive: boolean): Promise<Product>;
}
