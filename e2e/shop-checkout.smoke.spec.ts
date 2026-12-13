import { test, expect } from "@playwright/test";

test("home to catalog, 4-step Indonesian checkout, order tracking, QRIS payment & reorder @smoke", async ({
  page,
}) => {
  // 1. Beranda -> Katalog
  await page.goto("/");
  await page.getByRole("link", { name: /belanja sekarang/i }).click();
  await expect(page).toHaveURL(/\/products/, { timeout: 20_000 });

  // 2. Wait for hydration and add first available product to cart
  const addButtons = page.getByRole("button", { name: /^tambah$/i });
  await expect(addButtons.first()).toBeVisible({ timeout: 20_000 });
  await expect(async () => {
    await addButtons.first().click();
    await expect(
      page.getByRole("button", { name: /^kurangi$/i }).first()
    ).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 20_000 });

  // 3. Checkout Step 1: Indonesian address + map pin + shipping method
  await page.goto("/checkout");
  await expect(
    page.getByRole("heading", { name: /pembayaran/i })
  ).toBeVisible({ timeout: 20_000 });

  await page.getByLabel(/nama lengkap/i).fill("Sari Wulandari");
  await page.getByLabel(/telepon/i).fill("081234567890");
  await page.getByLabel(/alamat jalan/i).fill("Jl. Sudirman No. 123");
  await page.getByLabel(/kota/i).fill("Jakarta Selatan");
  await page.getByLabel(/provinsi/i).fill("DKI Jakarta");
  await page.getByLabel(/kode pos/i).fill("12190");

  const mapContainer = page.locator(".leaflet-container");
  await expect(mapContainer).toBeVisible({ timeout: 15_000 });
  await mapContainer.click();

  const continueButton = page.getByRole("button", { name: /lanjutkan/i });
  await expect(continueButton).toBeEnabled();
  await continueButton.click();

  // 4. Checkout Step 2: Delivery Slot
  const reviewOrderButton = page.getByRole("button", {
    name: /tinjau pesanan/i,
  });
  await expect(reviewOrderButton).toBeDisabled();
  await page.getByRole("button", { name: /slot tersisa/i }).first().click();
  await expect(reviewOrderButton).toBeEnabled();
  await reviewOrderButton.click();

  // 5. Checkout Step 3: Order Review -> Step 4
  await page.getByRole("button", { name: /buat pesanan/i }).click();

  // 6. Checkout Step 4: Payment selection -> FEFO-first place order -> /orders/[id]?token=...
  await page.getByText("QRIS", { exact: true }).click();
  await page.getByRole("button", { name: /konfirmasi & bayar/i }).click();

  await expect(page).toHaveURL(/\/orders\/ord-.*\?token=/, { timeout: 20_000 });
  await expect(page.getByText(/rincian produk/i)).toBeVisible({
    timeout: 15_000,
  });
  await expect(page.getByText(/menunggu pembayaran/i).first()).toBeVisible();

  // 7. Confirm simulated QRIS payment on /orders/[id]
  await page
    .getByRole("button", { name: /simulasikan pembayaran qris sekarang/i })
    .click();
  await expect(page.getByText("Dibayar", { exact: true }).first()).toBeVisible({
    timeout: 10_000,
  });

  // 8. 1-Click Reorder opens CartDrawer with items
  await page.getByRole("button", { name: /pesan lagi/i }).click();
  await expect(page.getByRole("heading", { name: /^cart$/i })).toBeVisible();
});
