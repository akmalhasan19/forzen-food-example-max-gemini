import { describe, expect, it, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ExpiryAlertTable } from "@/components/features/admin/expiry-alert-table";
import { resetMockDb } from "@/services/adapters/mock/mock-db";

describe("ExpiryAlertTable", () => {
  beforeEach(() => {
    resetMockDb();
  });

  it("sorts active inventory rows by nearest expiration date", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <ExpiryAlertTable />
      </QueryClientProvider>
    );

    const table = await screen.findByRole("table");
    const rows = within(table).getAllByRole("row");
    expect(rows.length).toBeGreaterThan(1);

    const firstDataRow = rows[1];
    expect(
      within(firstDataRow).getByText(/Tender Dada Ayam Organik/i)
    ).toBeInTheDocument();
  });
});
