import { test, expect } from "@playwright/test";

test("admin protection, dashboard KPIs, product CRUD & batch receive @smoke", async ({
  page,
}) => {
  // 1a. Unauthenticated visitor to /admin is redirected by proxy.ts to /login?redirect=/admin
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login\?redirect=%2Fadmin/, {
    timeout: 20_000,
  });

  // 1b. Non-admin customer logged in is blocked with Akses Ditolak on /admin
  const customerButton = page.getByRole("button", {
    name: /masuk sebagai pelanggan/i,
  });
  await expect(customerButton).toBeVisible({ timeout: 15_000 });
  await customerButton.click();
  await expect(page).toHaveURL(/\/admin/, { timeout: 25_000 });
  await expect(
    page.getByRole("heading", { name: /akses ditolak/i })
  ).toBeVisible({ timeout: 20_000 });

  // Logout from profile and log in as Admin
  await page.goto("/profile");
  await page.getByRole("button", { name: /keluar/i }).click();
  await expect(page).toHaveURL(/\/login/, { timeout: 15_000 });

  // 2. Login as Admin
  const adminButton = page.getByRole("button", { name: /masuk sebagai admin/i });
  await expect(adminButton).toBeVisible({ timeout: 15_000 });
  await adminButton.click();
  await expect(page).toHaveURL(/\/profile/, { timeout: 25_000 });

  // 3. Dashboard widgets in Indonesian
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: /dasbor/i })).toBeVisible({
    timeout: 20_000,
  });
  await expect(page.getByText(/penjualan \(hari ini\)/i)).toBeVisible();
  await expect(page.getByText(/produk terlaris/i)).toBeVisible();
  await expect(page.getByText(/peringatan kedaluwarsa/i)).toBeVisible();

  // 4. Create product in /admin/products
  await page.goto("/admin/products");
  const addProdButton = page.getByRole("button", { name: /tambah produk/i });
  await expect(addProdButton).toBeVisible({ timeout: 20_000 });
  await addProdButton.click();

  const productDialog = page.getByRole("dialog");
  await productDialog
    .getByLabel(/nama produk/i)
    .fill("Sate Lilit Ikan E2E");
  await productDialog
    .getByLabel(/deskripsi/i)
    .fill("Sate lilit ikan segar dibekukan cepat dengan bumbu khas.");
  await productDialog.getByLabel(/harga \(rp\)/i).fill("65000");
  await productDialog.getByLabel(/berat \(gram\)/i).fill("400");
  await productDialog
    .getByRole("button", { name: /^tambah produk$/i })
    .click();

  await expect(
    page.getByText("Sate Lilit Ikan E2E", { exact: true })
  ).toBeVisible();

  // 5. Receive batch in /admin/inventory
  await page.goto("/admin/inventory");
  const receiveBatchBtn = page.getByRole("button", {
    name: /terima batch baru/i,
  });
  await expect(receiveBatchBtn).toBeVisible({ timeout: 20_000 });
  await receiveBatchBtn.click();

  const batchDialog = page.getByRole("dialog");
  await batchDialog.getByLabel(/kode batch/i).fill("E2E-BATCH-001");
  await batchDialog.getByLabel(/jumlah diterima/i).fill("20");
  await batchDialog.getByRole("button", { name: /simpan batch/i }).click();

  await expect(
    page.getByText("E2E-BATCH-001", { exact: true })
  ).toBeVisible();
});
