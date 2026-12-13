import { describe, expect, it } from "vitest";
import {
  hasActiveCatalogFilters,
  parseFiltersFromSearchParams,
  serializeFiltersToSearchParams,
} from "@/lib/domain/catalog-url";
import { MOCK_CATEGORIES } from "@/lib/mock/categories";

describe("catalog-url domain helpers", () => {
  it("round-trips filters and converts whole IDR <-> priceCents", () => {
    const inputParams = new URLSearchParams(
      "q=salmon&category=seafood,meats&diet=halal,keto&temp=frozen&minPrice=50000&maxPrice=200000&inStock=1&sort=price_asc&view=list"
    );

    const parsed = parseFiltersFromSearchParams(inputParams, MOCK_CATEGORIES);
    expect(parsed).toEqual({
      query: "salmon",
      categoryIds: ["cat-002", "cat-003"],
      dietTags: ["halal", "keto"],
      temperature: ["frozen"],
      minPriceCents: 500,
      maxPriceCents: 2000,
      inStockOnly: true,
      sortBy: "price_asc",
      viewMode: "list",
    });
    expect(hasActiveCatalogFilters(parsed)).toBe(true);

    const serialized = serializeFiltersToSearchParams(parsed, MOCK_CATEGORIES);
    expect(serialized.get("q")).toBe("salmon");
    expect(serialized.get("category")).toBe("seafood,meats");
    expect(serialized.get("diet")).toBe("halal,keto");
    expect(serialized.get("temp")).toBe("frozen");
    expect(serialized.get("minPrice")).toBe("50000");
    expect(serialized.get("maxPrice")).toBe("200000");
    expect(serialized.get("inStock")).toBe("1");
    expect(serialized.get("sort")).toBe("price_asc");
    expect(serialized.get("view")).toBe("list");
  });

  it("ignores unknown values and returns clean defaults", () => {
    const parsed = parseFiltersFromSearchParams(
      new URLSearchParams("category=unknown&diet=invalid&sort=bogus&view=bogus"),
      MOCK_CATEGORIES
    );
    expect(parsed).toEqual({
      query: undefined,
      categoryIds: [],
      minPriceCents: undefined,
      maxPriceCents: undefined,
      temperature: undefined,
      dietTags: undefined,
      inStockOnly: false,
      sortBy: "featured",
      viewMode: "grid",
    });
    expect(hasActiveCatalogFilters(parsed)).toBe(false);
    expect(serializeFiltersToSearchParams(parsed, MOCK_CATEGORIES).toString()).toBe(
      ""
    );
  });
});
