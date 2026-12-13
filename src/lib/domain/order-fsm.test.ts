import { describe, expect, it } from "vitest";
import {
  canTransitionOrderStatus,
  getNextOrderStatus,
  shouldRestockOnCancel,
} from "@/lib/domain/order-fsm";

describe("order-fsm", () => {
  it("allows valid forward and cancel transitions for admin", () => {
    expect(canTransitionOrderStatus("pending", "paid", "admin")).toBe(true);
    expect(canTransitionOrderStatus("paid", "packed", "admin")).toBe(true);
    expect(canTransitionOrderStatus("packed", "shipped", "admin")).toBe(true);
    expect(canTransitionOrderStatus("shipped", "delivered", "admin")).toBe(
      true
    );

    expect(canTransitionOrderStatus("pending", "cancelled", "admin")).toBe(
      true
    );
    expect(canTransitionOrderStatus("paid", "cancelled", "admin")).toBe(true);
    expect(canTransitionOrderStatus("packed", "cancelled", "admin")).toBe(true);
    expect(canTransitionOrderStatus("shipped", "cancelled", "admin")).toBe(
      true
    );
  });

  it("blocks invalid skipping or terminal transitions for admin", () => {
    expect(canTransitionOrderStatus("pending", "shipped", "admin")).toBe(false);
    expect(canTransitionOrderStatus("delivered", "cancelled", "admin")).toBe(
      false
    );
    expect(canTransitionOrderStatus("cancelled", "pending", "admin")).toBe(
      false
    );
  });

  it("allows customer to cancel only pending orders", () => {
    expect(canTransitionOrderStatus("pending", "cancelled", "customer")).toBe(
      true
    );
    expect(canTransitionOrderStatus("paid", "cancelled", "customer")).toBe(
      false
    );
    expect(canTransitionOrderStatus("packed", "cancelled", "customer")).toBe(
      false
    );
    expect(canTransitionOrderStatus("shipped", "cancelled", "customer")).toBe(
      false
    );
    expect(canTransitionOrderStatus("pending", "paid", "customer")).toBe(
      false
    );
  });

  it("restocks on cancel for pending/paid/packed but NOT shipped", () => {
    expect(shouldRestockOnCancel("pending")).toBe(true);
    expect(shouldRestockOnCancel("paid")).toBe(true);
    expect(shouldRestockOnCancel("packed")).toBe(true);
    expect(shouldRestockOnCancel("shipped")).toBe(false);
    expect(shouldRestockOnCancel("delivered")).toBe(false);
    expect(shouldRestockOnCancel("cancelled")).toBe(false);
  });

  it("returns next forward status correctly", () => {
    expect(getNextOrderStatus("pending")).toBe("paid");
    expect(getNextOrderStatus("paid")).toBe("packed");
    expect(getNextOrderStatus("packed")).toBe("shipped");
    expect(getNextOrderStatus("shipped")).toBe("delivered");
    expect(getNextOrderStatus("delivered")).toBeNull();
    expect(getNextOrderStatus("cancelled")).toBeNull();
  });
});
