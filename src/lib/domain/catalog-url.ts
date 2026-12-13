import { DEFAULT_FILTERS } from "@/lib/constants/filters";
import type {
  CatalogFilters,
  Category,
  DietTag,
  SortOption,
  TemperatureRequirement,
  ViewMode,
} from "@/types/domain";

const VALID_DIET_TAGS = new Set<DietTag>([
  "vegan",
  "keto",
  "gluten_free",
  "high_protein",
  "halal",
]);

const VALID_TEMPS = new Set<TemperatureRequirement>([
  "frozen",
  "chilled",
  "ambient",
]);

const VALID_SORTS = new Set<SortOption>([
  "featured",
  "price_asc",
  "price_desc",
  "newest",
]);

const VALID_VIEWS = new Set<ViewMode>(["grid", "list"]);

type SearchParamsLike =
  | URLSearchParams
  | { get(name: string): string | null }
  | Record<string, string | string[] | undefined>;

function readParam(params: SearchParamsLike, key: string): string | null {
  if (typeof (params as { get?: unknown }).get === "function") {
    return (params as { get(name: string): string | null }).get(key);
  }
  const record = params as Record<string, string | string[] | undefined>;
  const value = record[key];
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

function splitCsv(raw: string | null): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

/**
 * Parse URL search params into strongly typed CatalogFilters.
 * Price parameters (`minPrice`, `maxPrice`) are in whole IDR (e.g. 50000 for Rp50.000)
 * and converted to `priceCents` (1 unit = Rp100).
 */
export function parseFiltersFromSearchParams(
  params: SearchParamsLike,
  categories: ReadonlyArray<Category>
): CatalogFilters {
  const queryRaw = readParam(params, "q")?.trim();
  const categorySlugs = splitCsv(readParam(params, "category"));
  const slugToId = new Map(categories.map((cat) => [cat.slug, cat.id]));
  const categoryIds = categorySlugs
    .map((slug) => slugToId.get(slug))
    .filter((id): id is string => Boolean(id));

  const dietRaw = splitCsv(readParam(params, "diet"));
  const dietTags = dietRaw.filter((tag): tag is DietTag =>
    VALID_DIET_TAGS.has(tag as DietTag)
  );

  const tempRaw = splitCsv(readParam(params, "temp"));
  const temperature = tempRaw.filter((temp): temp is TemperatureRequirement =>
    VALID_TEMPS.has(temp as TemperatureRequirement)
  );

  const minIdrRaw = readParam(params, "minPrice");
  const maxIdrRaw = readParam(params, "maxPrice");
  const minIdr = minIdrRaw ? Number(minIdrRaw) : NaN;
  const maxIdr = maxIdrRaw ? Number(maxIdrRaw) : NaN;

  const minPriceCents =
    Number.isFinite(minIdr) && minIdr > 0 ? Math.round(minIdr / 100) : undefined;
  const maxPriceCents =
    Number.isFinite(maxIdr) && maxIdr > 0 ? Math.round(maxIdr / 100) : undefined;

  const inStockRaw = readParam(params, "inStock");
  const inStockOnly = inStockRaw === "1" || inStockRaw === "true";

  const sortRaw = readParam(params, "sort");
  const sortBy: SortOption = VALID_SORTS.has(sortRaw as SortOption)
    ? (sortRaw as SortOption)
    : DEFAULT_FILTERS.sortBy;

  const viewRaw = readParam(params, "view");
  const viewMode: ViewMode = VALID_VIEWS.has(viewRaw as ViewMode)
    ? (viewRaw as ViewMode)
    : DEFAULT_FILTERS.viewMode;

  return {
    query: queryRaw || undefined,
    categoryIds,
    minPriceCents,
    maxPriceCents,
    temperature: temperature.length > 0 ? temperature : undefined,
    dietTags: dietTags.length > 0 ? dietTags : undefined,
    inStockOnly,
    sortBy,
    viewMode,
  };
}

/**
 * Serialize CatalogFilters back to URLSearchParams.
 * `priceCents` are converted back to whole IDR (`minPrice`, `maxPrice`).
 */
export function serializeFiltersToSearchParams(
  filters: CatalogFilters,
  categories: ReadonlyArray<Category>
): URLSearchParams {
  const params = new URLSearchParams();
  const idToSlug = new Map(categories.map((cat) => [cat.id, cat.slug]));

  const query = filters.query?.trim();
  if (query) {
    params.set("q", query);
  }

  const categorySlugs = filters.categoryIds
    .map((id) => idToSlug.get(id))
    .filter((slug): slug is string => Boolean(slug));
  if (categorySlugs.length > 0) {
    params.set("category", categorySlugs.join(","));
  }

  if (filters.dietTags && filters.dietTags.length > 0) {
    params.set("diet", filters.dietTags.join(","));
  }

  if (filters.temperature && filters.temperature.length > 0) {
    params.set("temp", filters.temperature.join(","));
  }

  if (filters.minPriceCents !== undefined && filters.minPriceCents > 0) {
    params.set("minPrice", String(Math.round(filters.minPriceCents * 100)));
  }

  if (filters.maxPriceCents !== undefined && filters.maxPriceCents > 0) {
    params.set("maxPrice", String(Math.round(filters.maxPriceCents * 100)));
  }

  if (filters.inStockOnly) {
    params.set("inStock", "1");
  }

  if (filters.sortBy && filters.sortBy !== "featured") {
    params.set("sort", filters.sortBy);
  }

  if (filters.viewMode && filters.viewMode !== "grid") {
    params.set("view", filters.viewMode);
  }

  return params;
}

/**
 * Check if any active search/filter/sort criteria is set (triggers Mode B in ShopMain).
 */
export function hasActiveCatalogFilters(filters: CatalogFilters): boolean {
  return Boolean(
    filters.query?.trim() ||
      filters.categoryIds.length > 0 ||
      (filters.dietTags && filters.dietTags.length > 0) ||
      (filters.temperature && filters.temperature.length > 0) ||
      filters.minPriceCents !== undefined ||
      filters.maxPriceCents !== undefined ||
      filters.inStockOnly ||
      filters.sortBy !== "featured"
  );
}
