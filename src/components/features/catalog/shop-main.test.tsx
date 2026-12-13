import { describe, expect, it, beforeEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useSyncExternalStore, type ReactElement } from "react";
import { ShopMain } from "@/components/features/catalog/shop-main";
import { useUiStore } from "@/store/ui-store";
import { MOCK_PRODUCTS } from "@/lib/mock/products";
import { MOCK_CATEGORIES } from "@/lib/mock/categories";
import { resetMockDb } from "@/services/adapters/mock/mock-db";

let currentSearch = "";
let cachedSearchString = "";
let cachedParams = new URLSearchParams("");
const listeners = new Set<() => void>();

function setMockSearch(url: string) {
  const idx = url.indexOf("?");
  currentSearch = idx >= 0 ? url.slice(idx + 1) : "";
  listeners.forEach((fn) => fn());
}

function getSnapshot() {
  if (currentSearch !== cachedSearchString) {
    cachedSearchString = currentSearch;
    cachedParams = new URLSearchParams(currentSearch);
  }
  return cachedParams;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

vi.mock("next/navigation", () => ({
  usePathname: () => "/products",
  useRouter: () => ({
    push: (url: string) => setMockSearch(url),
    replace: (url: string) => setMockSearch(url),
  }),
  useSearchParams: () => useSyncExternalStore(subscribe, getSnapshot, getSnapshot),
}));

function renderWithQuery(ui: ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
  );
}

describe("ShopMain dual-mode catalog", () => {
  beforeEach(() => {
    localStorage.clear();
    resetMockDb();
    currentSearch = "";
    cachedSearchString = "";
    cachedParams = new URLSearchParams("");
    listeners.clear();
    useUiStore.setState({
      viewMode: "grid",
      cartOpen: false,
      mobileNavOpen: false,
    });
  });

  it("renders rails in Mode A and switches to filtered Grid/List in Mode B", async () => {
    const user = userEvent.setup();
    renderWithQuery(
      <ShopMain
        products={MOCK_PRODUCTS}
        categories={MOCK_CATEGORIES}
        bestSellers={MOCK_PRODUCTS.slice(0, 4)}
      />
    );

    // Mode A shows rails ("Paling Laris" + category rails)
    expect(
      screen.getByRole("heading", { name: /paling laris/i })
    ).toBeInTheDocument();
    expect(screen.getAllByTestId("rail-product-card").length).toBeGreaterThan(0);

    // Click category pill "Makanan Laut" -> switches to Mode B Grid
    await user.click(screen.getByRole("button", { name: "Makanan Laut" }));

    await waitFor(() => {
      expect(currentSearch).toContain("category=seafood");
      expect(screen.getAllByTestId("product-card").length).toBeGreaterThan(0);
    });

    // Toggle to List view -> renders ProductListRow and persists viewMode in frozen-ui-v1
    await user.click(screen.getByRole("button", { name: /tampilan daftar/i }));

    await waitFor(() => {
      expect(currentSearch).toContain("view=list");
      expect(screen.getAllByTestId("product-list-row").length).toBeGreaterThan(
        0
      );
      const persisted = localStorage.getItem("frozen-ui-v1");
      expect(persisted).toContain('"viewMode":"list"');
    });

    // Reset all filters returns to Mode A rails
    await user.click(screen.getByRole("button", { name: /reset semua/i }));

    await waitFor(() => {
      expect(currentSearch).toBe("");
      expect(
        screen.getByRole("heading", { name: /paling laris/i })
      ).toBeInTheDocument();
    });
  }, 15_000);

  it("filters by URL diet and query params and shows empty state reset", async () => {
    currentSearch = "q=tidak-ada-produk-xyz&diet=halal";
    const user = userEvent.setup();
    renderWithQuery(
      <ShopMain
        products={MOCK_PRODUCTS}
        categories={MOCK_CATEGORIES}
        bestSellers={MOCK_PRODUCTS.slice(0, 4)}
      />
    );

    await waitFor(() => {
      expect(
        screen.getByText(/tidak ada produk yang sesuai dengan filter anda/i)
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /atur ulang filter/i }));

    await waitFor(() => {
      expect(currentSearch).toBe("");
    });
  });
});
