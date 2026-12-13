import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useReorder } from "@/hooks/use-reorder";
import { syncGuestWishlistOnLogin, useWishlist } from "@/hooks/use-wishlist";
import { resetMockDb } from "@/services/adapters/mock/mock-db";
import { getInventoryService } from "@/services/inventory.service";
import { getOrderService } from "@/services/order.service";
import { getProductService } from "@/services/product.service";
import { getUserService } from "@/services/user.service";
import { useAuthStore } from "@/store/auth-store";
import { useCartStore } from "@/store/cart-store";
import { useUiStore } from "@/store/ui-store";
import { useWishlistStore } from "@/store/wishlist-store";
import type { OrderItem } from "@/types/domain";

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    warning: vi.fn(),
    error: vi.fn(),
  },
}));

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

describe("Phase 3 Post-Purchase, Reorder, Address Book, & Wishlist", () => {
  beforeEach(() => {
    resetMockDb();
    useAuthStore.setState({ user: null, isAuthenticated: false });
    useCartStore.setState({ items: [] });
    useUiStore.setState({ cartOpen: false });
    useWishlistStore.setState({ productIds: [] });
  });

  it("reorders with full stock and caps partial stock gracefully while skipping out-of-stock items", async () => {
    const productService = getProductService();
    const inventoryService = getInventoryService();

    const pFull = await productService.create({
      categoryId: "cat-001",
      name: "Ayam Panggang Reorder",
      slug: "ayam-panggang-reorder",
      description: "Produk uji reorder dengan stok mencukupi.",
      imageUrl: "/images/products/wild-salmon.webp",
      priceCents: 750,
      weightGrams: 300,
      temperatureRequirement: "frozen",
      dietTags: ["halal"],
      isActive: true,
    });
    const pPartial = await productService.create({
      categoryId: "cat-002",
      name: "Salmon Reorder Terbatas",
      slug: "salmon-reorder-terbatas",
      description: "Produk uji reorder dengan stok tersisa 2.",
      imageUrl: "/images/products/wild-salmon.webp",
      priceCents: 1200,
      weightGrams: 400,
      temperatureRequirement: "frozen",
      dietTags: ["halal"],
      isActive: true,
    });
    const pEmpty = await productService.create({
      categoryId: "cat-003",
      name: "Es Krim Habis",
      slug: "es-krim-habis",
      description: "Produk uji reorder yang stoknya habis.",
      imageUrl: "/images/products/wild-salmon.webp",
      priceCents: 450,
      weightGrams: 200,
      temperatureRequirement: "frozen",
      dietTags: ["halal"],
      isActive: true,
    });

    await inventoryService.receiveBatch({
      productId: pFull.id,
      batchCode: "REO-FULL-01",
      quantityAvailable: 10,
      expiresAt: new Date(Date.now() + 30 * 86_400_000).toISOString(),
      storageTempC: -18,
      warehouseLocation: "Freezer-A-01",
    });
    await inventoryService.receiveBatch({
      productId: pPartial.id,
      batchCode: "REO-PART-01",
      quantityAvailable: 2,
      expiresAt: new Date(Date.now() + 30 * 86_400_000).toISOString(),
      storageTempC: -18,
      warehouseLocation: "Freezer-A-02",
    });

    const orderItems: OrderItem[] = [
      {
        id: "oi-1",
        orderId: "ord-test",
        productId: pFull.id,
        productNameSnapshot: pFull.name,
        productImageSnapshot: pFull.imageUrl,
        productSlugSnapshot: pFull.slug,
        quantity: 3,
        unitPriceCents: pFull.priceCents,
        lineWeightGrams: 900,
        lineTotalCents: pFull.priceCents * 3,
      },
      {
        id: "oi-2",
        orderId: "ord-test",
        productId: pPartial.id,
        productNameSnapshot: pPartial.name,
        productImageSnapshot: pPartial.imageUrl,
        productSlugSnapshot: pPartial.slug,
        quantity: 5, // exceeds current stock of 2
        unitPriceCents: pPartial.priceCents,
        lineWeightGrams: 2000,
        lineTotalCents: pPartial.priceCents * 5,
      },
      {
        id: "oi-3",
        orderId: "ord-test",
        productId: pEmpty.id,
        productNameSnapshot: pEmpty.name,
        productImageSnapshot: pEmpty.imageUrl,
        productSlugSnapshot: pEmpty.slug,
        quantity: 1,
        unitPriceCents: pEmpty.priceCents,
        lineWeightGrams: 200,
        lineTotalCents: pEmpty.priceCents,
      },
    ];

    const { result } = renderHook(() => useReorder(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.reorder(orderItems);
    });

    const cartItems = useCartStore.getState().items;
    expect(cartItems).toHaveLength(2);
    expect(cartItems.find((i) => i.productId === pFull.id)?.qty).toBe(3);
    expect(cartItems.find((i) => i.productId === pPartial.id)?.qty).toBe(2);
    expect(cartItems.find((i) => i.productId === pEmpty.id)).toBeUndefined();
    expect(useUiStore.getState().cartOpen).toBe(true);
  });

  it("allows guest customer to cancel a pending order and restores FEFO stock", async () => {
    const productService = getProductService();
    const orderService = getOrderService();

    const beforeSnapshot = await productService.inventorySnapshot();
    const initialStock = beforeSnapshot["prod-001"] ?? 0;
    expect(initialStock).toBeGreaterThanOrEqual(2);

    const slots = await orderService.deliverySlots();
    const placed = await orderService.place({
      items: [{ productId: "prod-001", qty: 2 }],
      shippingMethod: "standard",
      paymentMethod: "bca_va",
      deliverySlotId: slots[0].id,
      deliveryAddress: {
        fullName: "Tamu ColdFresh",
        phone: "081234567890",
        street: "Jl. Thamrin No. 5",
        city: "Jakarta Pusat",
        state: "DKI Jakarta",
        zip: "10350",
        lat: -6.19,
        lng: 106.82,
      },
    });

    expect(placed.order.status).toBe("pending");
    expect(placed.guestToken).toBeTruthy();

    // Wrong token is rejected
    expect(await orderService.byId(placed.order.id, "wrong-token")).toBeNull();
    // Valid token succeeds
    const loaded = await orderService.byId(placed.order.id, placed.guestToken);
    expect(loaded?.id).toBe(placed.order.id);

    const midSnapshot = await productService.inventorySnapshot();
    expect(midSnapshot["prod-001"]).toBe(initialStock - 2);

    const cancelled = await orderService.cancelByCustomer(
      placed.order.id,
      placed.guestToken
    );
    expect(cancelled.status).toBe("cancelled");

    const afterSnapshot = await productService.inventorySnapshot();
    expect(afterSnapshot["prod-001"]).toBe(initialStock);
  });

  it("merges guest wishlist into user account on login without duplicates", async () => {
    const userService = getUserService();
    const profileId = "user-002";

    await userService.toggleWishlist(profileId, "prod-001");
    useWishlistStore.setState({ productIds: ["prod-001", "prod-003"] });

    const merged = await syncGuestWishlistOnLogin(profileId);
    expect(merged).toEqual(["prod-001", "prod-003"]);
    expect(useWishlistStore.getState().productIds).toEqual([]);

    const savedOnServer = await userService.listWishlistIds(profileId);
    expect(savedOnServer).toEqual(["prod-001", "prod-003"]);

    // Verify useWishlist hook reads logged-in wishlist
    const customer = await userService.byId(profileId);
    useAuthStore.setState({ user: customer, isAuthenticated: true });

    const { result } = renderHook(() => useWishlist(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isWishlisted("prod-003")).toBe(true);
    });
  });

  it("maintains single default address per user and persists support messages", async () => {
    const userService = getUserService();
    const profileId = "user-002";

    const second = await userService.saveAddress(profileId, {
      label: "Kantor",
      fullName: "Sari Wulandari",
      phone: "081300020200",
      street: "Jl. Kuningan No. 88",
      city: "Jakarta Selatan",
      state: "DKI Jakarta",
      zip: "12940",
      lat: -6.2297,
      lng: 106.8295,
      isDefault: true,
    });

    const addresses = await userService.listAddresses(profileId);
    const defaults = addresses.filter((a) => a.isDefault);
    expect(defaults).toHaveLength(1);
    expect(defaults[0].id).toBe(second.id);

    await userService.submitMessage({
      profileId,
      name: "Sari Wulandari",
      email: "pelanggan@contoh.com",
      subject: "support",
      message: "Mohon info jadwal pengiriman minggu ini.",
    });

    const messages = await userService.listMessages(profileId);
    expect(messages).toHaveLength(1);
    expect(messages[0].status).toBe("open");
  });
});
