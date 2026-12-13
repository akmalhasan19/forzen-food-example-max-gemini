# ColdFresh Supabase Adapter

Direktori ini berisi implementasi Supabase untuk seluruh kontrak `I*Service`:

- `auth.repository.supabase.ts` (`IAuthService` via `@supabase/ssr` browser client)
- `product.repository.supabase.ts` (`IProductService` via `/api/products`, `/api/categories`, `/api/inventory/snapshot`, `/api/admin/products`)
- `inventory.repository.supabase.ts` (`IInventoryService` via `/api/admin/inventory/batches`)
- `order.repository.supabase.ts` (`IOrderService` via `/api/orders`, `/api/delivery-slots`, `/api/admin/orders`)
- `user.repository.supabase.ts` (`IUserService` via `/api/account/*`, `/api/contact`)
- `http-client.ts` (envelope parser & `OrderServiceError` mapper)

## Setup Lokal & Staging

1. **Salin Environment Variables**:
   ```bash
   cp .env.example .env.local
   ```
   Isi `NEXT_PUBLIC_DATA_SOURCE=supabase`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, dan `SUPABASE_SECRET_KEY`.

2. **Jalankan Supabase Lokal (Docker) & Migrasi**:
   ```bash
   supabase start
   supabase db reset
   ```
   Migrasi berada di `supabase/migrations/*_coldfresh_core_4_features.sql` (sinkron dengan `database/schema.sql`).

3. **Seed Data Katalog & Batch FEFO (Idempoten)**:
   ```bash
   pnpm db:seed
   ```

4. **Buat Akun Admin Pertama**:
   - Daftar akun baru melalui `/login` atau modal Register (atau buat user di Supabase Studio Auth).
   - Promosikan role menjadi `admin` lewat SQL Editor / `psql` (hanya bisa dilakukan dari SQL / `service_role`, tidak bisa dari client):
     ```sql
     UPDATE public.profiles SET role = 'admin' WHERE email = 'admin@frozenfresh.com';
     ```

5. **Audit Keamanan Database**:
   ```bash
   supabase db advisors
   ```
   Pastikan `0` warning untuk RLS, `SECURITY DEFINER`, view `security_invoker`, dan index FK.

## Troubleshooting

- **`Konfigurasi Supabase belum lengkap`**: pastikan `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` tidak kosong saat `NEXT_PUBLIC_DATA_SOURCE=supabase`.
- **`42501: permission denied for schema private`**: pastikan policy `SELECT` untuk `anon` pada `categories` dan `products` terpisah dari `TO authenticated` (lihat migrasi).
- **Email konfirmasi saat daftar**: jika *Confirm Email* aktif di Supabase Auth, user akan melihat pesan verifikasi dan diarahkan melalui `GET /auth/callback`. Untuk demo cepat, matikan *Confirm Email* di dashboard Supabase Auth.
