import { describe, expect, it, beforeEach, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import CheckoutPage from "@/app/(shop)/checkout/page";
import { resetMockDb } from "@/services/adapters/mock/mock-db";
import { useAuthStore } from "@/store/auth-store";
import { useCartStore } from "@/store/cart-store";
import { useCheckoutStore } from "@/store/checkout-store";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("@/components/features/checkout/delivery-slot-picker", () => ({
  DeliverySlotPicker: () => <div data-testid="delivery-slot-picker" />,
}));

vi.mock("@/components/features/checkout/map-picker", () => ({
  MapPicker: () => <div data-testid="map-picker" />,
}));

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <CheckoutPage />
    </QueryClientProvider>
  );
}

describe("checkout workflow & cold-chain zone guard", () => {
  beforeEach(() => {
    resetMockDb();
    useAuthStore.setState({ user: null, isAuthenticated: false });
    useCartStore.setState({
      items: [
        {
          productId: "prod-001",
          qty: 1,
          unitPriceCents: 899,
          unitWeightGrams: 340,
          temperatureRequirement: "frozen",
          name: "Mangkuk Ayam Panggang & Quinoa",
          imageUrl: "/images/products/placeholder.svg",
          slug: "grilled-chicken-bowl",
        },
      ],
    });

    useCheckoutStore.setState({
      step: 2,
      shippingMethod: "standard",
      paymentMethod: null,
      deliverySlot: null,
      deliveryAddress: {
        fullName: "",
        street: "",
        city: "",
        state: "",
        zip: "",
        phone: "",
      },
    });
  });

  it("blocks review action without delivery slot in Step 2", () => {
    const { rerender } = renderPage();

    expect(
      screen.getByRole("button", { name: /tinjau pesanan/i })
    ).toBeDisabled();

    act(() => {
      useCheckoutStore.setState({
        deliverySlot: {
          id: "slot-1",
          date: "2026-12-15",
          startTime: "2026-12-15T10:00:00.000Z",
          endTime: "2026-12-15T12:00:00.000Z",
          capacity: 10,
          booked: 2,
        },
        deliveryAddress: {
          fullName: "Sari Wulandari",
          street: "Jl. Sudirman No. 123",
          city: "Jakarta Selatan",
          state: "DKI Jakarta",
          zip: "12190",
          phone: "081234567890",
          lat: -6.2088,
          lng: 106.8456,
        },
      });
    });

    rerender(
      <QueryClientProvider client={new QueryClient()}>
        <CheckoutPage />
      </QueryClientProvider>
    );

    expect(
      screen.getByRole("button", { name: /tinjau pesanan/i })
    ).toBeEnabled();
  });

  it("disables standard shipping at ~20km and auto-switches to valid cold-chain method", async () => {
    act(() => {
      useCheckoutStore.setState({
        step: 1,
        shippingMethod: "standard",
        deliveryAddress: {
          fullName: "Sari Wulandari",
          street: "Jl. Raya Bogor KM 25",
          city: "Depok",
          state: "Jawa Barat",
          zip: "16411",
          phone: "081234567890",
          lat: -6.39, // ~20.1 km from Jakarta seller
          lng: 106.8456,
        },
      });
    });

    renderPage();

    await waitFor(() => {
      expect(useCheckoutStore.getState().shippingMethod).toBe("priority_cold");
    });

    const standardRadio = screen.getByRole("radio", {
      name: /pengiriman standar/i,
    });
    expect(standardRadio).toBeDisabled();
    expect(
      screen.getByText(/melebihi batas aman 15 km untuk produk beku/i)
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /lanjutkan/i })).toBeEnabled();
  });

  it("blocks proceeding in Step 1 when frozen cart exceeds 50 km max radius", () => {
    act(() => {
      useCheckoutStore.setState({
        step: 1,
        shippingMethod: "priority_cold",
        deliveryAddress: {
          fullName: "Sari Wulandari",
          street: "Jl. Asia Afrika No. 10",
          city: "Bandung",
          state: "Jawa Barat",
          zip: "40111",
          phone: "081234567890",
          lat: -6.9175, // ~118 km from Jakarta
          lng: 107.6191,
        },
      });
    });

    renderPage();

    expect(
      screen.getByText(/jarak melebihi batas jangkauan rantai dingin/i)
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /lanjutkan/i })).toBeDisabled();
  });
});
