import { beforeEach, describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import AdminOrdersPage from "@/app/admin/orders/page";
import { resetMockDb } from "@/services/adapters/mock/mock-db";
import { getInventoryService } from "@/services/inventory.service";
import { getOrderService } from "@/services/order.service";
import { getProductService } from "@/services/product.service";
import { useAuthStore } from "@/store/auth-store";

describe("Admin Ops & FEFO End-to-End Integration", () => {
  beforeEach(() => {
    resetMockDb();
    useAuthStore.setState({ user: null, isAuthenticated: false });
  });

  it("flows from Admin product/batch creation to FEFO multi-batch checkout, admin order sync, and restock on cancel", async () => {
    const productService = getProductService();
    const inventoryService = getInventoryService();
    const orderService = getOrderService();

    // 1. Admin creates a new product (initial stock = 0)
    const createdProduct = await productService.create({
      categoryId: "cat-002",
      name: "Udang Kupas Beku Premium",
      slug: "udang-kupas-beku-premium",
      description: "Udang kupas segar dibekukan cepat pada suhu -20C.",
      imageUrl: "/images/products/wild-salmon.webp",
      priceCents: 1150,
      weightGrams: 500,
      temperatureRequirement: "frozen",
      dietTags: ["halal", "high_protein"],
      isActive: true,
    });
    expect(createdProduct.inventoryAvailable).toBe(0);

    // 2. Admin receives two batches with different expiry dates
    const batchEarly = await inventoryService.receiveBatch({
      productId: createdProduct.id,
      batchCode: "UDG-EARLY-01",
      quantityAvailable: 4,
      expiresAt: new Date(Date.now() + 10 * 86_400_000).toISOString(),
      storageTempC: -20,
      warehouseLocation: "Freezer-B-01",
    });

    const batchLate = await inventoryService.receiveBatch({
      productId: createdProduct.id,
      batchCode: "UDG-LATE-02",
      quantityAvailable: 6,
      expiresAt: new Date(Date.now() + 40 * 86_400_000).toISOString(),
      storageTempC: -20,
      warehouseLocation: "Freezer-B-02",
    });

    let snapshot = await productService.inventorySnapshot();
    expect(snapshot[createdProduct.id]).toBe(10);

    // 3. Customer places an order for 7 units (must split 4 from early + 3 from late)
    const slots = await orderService.deliverySlots();
    const placeResult = await orderService.place({
      items: [{ productId: createdProduct.id, qty: 7 }],
      shippingMethod: "express",
      paymentMethod: "qris",
      deliverySlotId: slots[0].id,
      deliveryAddress: {
        fullName: "Budi Santoso",
        phone: "081234567890",
        street: "Jl. Gatot Subroto No. 10",
        city: "Jakarta Selatan",
        state: "DKI Jakarta",
        zip: "12930",
        lat: -6.22,
        lng: 106.83,
      },
    });

    expect(placeResult.order.status).toBe("pending");
    expect(placeResult.guestToken).toBeTruthy();

    const orderItem = placeResult.order.items[0];
    expect(orderItem.productNameSnapshot).toBe("Udang Kupas Beku Premium");
    expect(orderItem.batchAllocations).toHaveLength(2);
    expect(orderItem.batchAllocations?.[0]).toMatchObject({
      inventoryBatchId: batchEarly.id,
      quantity: 4,
    });
    expect(orderItem.batchAllocations?.[1]).toMatchObject({
      inventoryBatchId: batchLate.id,
      quantity: 3,
    });

    // Sellable stock reduced from 10 to 3
    snapshot = await productService.inventorySnapshot();
    expect(snapshot[createdProduct.id]).toBe(3);

    // 4. Order appears in AdminOrdersPage
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={queryClient}>
        <AdminOrdersPage />
      </QueryClientProvider>
    );

    const shortOrderId = `#${placeResult.order.id.slice(0, 8)}`;
    expect(await screen.findByText(shortOrderId)).toBeInTheDocument();

    // 5. Admin advances pending -> paid -> packed, then cancels (must restock!)
    await orderService.updateStatus(placeResult.order.id, "paid");
    await orderService.updateStatus(placeResult.order.id, "packed");
    await orderService.updateStatus(placeResult.order.id, "cancelled");

    snapshot = await productService.inventorySnapshot();
    expect(snapshot[createdProduct.id]).toBe(10);

    // 6. Shipped order cancelled by admin does NOT restock
    const secondOrder = await orderService.place({
      items: [{ productId: createdProduct.id, qty: 2 }],
      shippingMethod: "priority_cold",
      paymentMethod: "bca_va",
      deliverySlotId: slots[1].id,
      deliveryAddress: {
        fullName: "Budi Santoso",
        phone: "081234567890",
        street: "Jl. Gatot Subroto No. 10",
        city: "Jakarta Selatan",
        state: "DKI Jakarta",
        zip: "12930",
        lat: -6.22,
        lng: 106.83,
      },
    });
    await orderService.updateStatus(secondOrder.order.id, "paid");
    await orderService.updateStatus(secondOrder.order.id, "packed");
    await orderService.updateStatus(secondOrder.order.id, "shipped");
    await orderService.updateStatus(secondOrder.order.id, "cancelled");

    snapshot = await productService.inventorySnapshot();
    expect(snapshot[createdProduct.id]).toBe(8);

    // 7. Verify quarantine & write-off exclude stock from sellable snapshot
    await inventoryService.adjustBatch({
      batchId: batchEarly.id,
      status: "quarantined",
      reason: "Pemeriksaan kualitas suhu",
    });
    snapshot = await productService.inventorySnapshot();
    // batchEarly had 2 remaining (4 - 2 from secondOrder), now quarantined -> only batchLate (6) remains
    expect(snapshot[createdProduct.id]).toBe(6);

    const batches = await inventoryService.listBatches({
      productId: createdProduct.id,
    });
    expect(batches.some((b) => b.batchCode === "UDG-EARLY-01")).toBe(true);
    expect(within(document.body).getByText("Pesanan")).toBeInTheDocument();
  });
});
