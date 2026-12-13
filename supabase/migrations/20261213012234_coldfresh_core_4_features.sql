-- ============================================================
-- ColdFresh – Complete Supabase PostgreSQL Schema, RPCs & RLS
-- ============================================================
-- Synchronized with supabase/migrations/*_coldfresh_core_4_features.sql
-- ============================================================

-- ── Extensions ───────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ── Enums ────────────────────────────────────────────────────
DO $$ BEGIN
  CREATE TYPE public.user_role AS ENUM ('admin', 'customer');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.temperature_requirement AS ENUM ('frozen', 'chilled', 'ambient');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.order_status AS ENUM ('pending', 'paid', 'packed', 'shipped', 'delivered', 'cancelled');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.shipping_method AS ENUM ('standard', 'express', 'priority_cold');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.payment_method AS ENUM (
    'bca_va',
    'mandiri_va',
    'bni_va',
    'bri_va',
    'gopay',
    'qris',
    'credit_card'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.batch_status AS ENUM ('active', 'quarantined', 'written_off');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ── Profiles ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email       TEXT NOT NULL UNIQUE,
  full_name   TEXT NOT NULL DEFAULT '',
  role        public.user_role NOT NULL DEFAULT 'customer',
  phone       TEXT NOT NULL DEFAULT '',
  avatar_url  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Categories ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.categories (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug        TEXT NOT NULL UNIQUE,
  name        TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  image_url   TEXT NOT NULL DEFAULT '',
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Products ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.products (
  id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id              UUID NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  slug                     TEXT NOT NULL UNIQUE,
  name                     TEXT NOT NULL,
  description              TEXT NOT NULL DEFAULT '',
  image_url                TEXT NOT NULL DEFAULT '',
  price_cents              INTEGER NOT NULL CHECK (price_cents >= 0),
  weight_grams             INTEGER NOT NULL CHECK (weight_grams > 0),
  temperature_requirement  public.temperature_requirement NOT NULL DEFAULT 'frozen',
  diet_tags                TEXT[] NOT NULL DEFAULT '{}',
  is_flash_sale            BOOLEAN NOT NULL DEFAULT FALSE,
  flash_sale_ends_at       TIMESTAMPTZ,
  is_active                BOOLEAN NOT NULL DEFAULT TRUE,
  created_at               TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at               TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Inventory Batches ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.inventory_batches (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id          UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  batch_code          TEXT NOT NULL UNIQUE,
  quantity_available  INTEGER NOT NULL CHECK (quantity_available >= 0),
  status              public.batch_status NOT NULL DEFAULT 'active',
  status_reason       TEXT,
  received_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at          TIMESTAMPTZ NOT NULL,
  storage_temp_c      NUMERIC(5,2) NOT NULL,
  warehouse_location  TEXT NOT NULL DEFAULT '',
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Orders ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.orders (
  id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id                UUID REFERENCES public.profiles(id) ON DELETE RESTRICT,
  guest_token_hash          TEXT,
  status                    public.order_status NOT NULL DEFAULT 'pending',
  shipping_method           public.shipping_method NOT NULL DEFAULT 'standard',
  payment_method            public.payment_method NOT NULL,
  payment_instructions      JSONB NOT NULL DEFAULT '{}'::jsonb,
  subtotal_cents            INTEGER NOT NULL CHECK (subtotal_cents >= 0),
  shipping_cents            INTEGER NOT NULL CHECK (shipping_cents >= 0),
  discount_cents            INTEGER NOT NULL DEFAULT 0 CHECK (discount_cents >= 0),
  total_cents               INTEGER NOT NULL CHECK (total_cents >= 0),
  distance_km               NUMERIC(8,2) NOT NULL DEFAULT 0,
  delivery_slot_start       TIMESTAMPTZ NOT NULL,
  delivery_slot_end         TIMESTAMPTZ NOT NULL,
  delivery_address          JSONB NOT NULL,
  melting_estimate_minutes  INTEGER NOT NULL DEFAULT 0,
  created_at                TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at                TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Order Items ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.order_items (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id                UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id              UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  inventory_batch_id      UUID REFERENCES public.inventory_batches(id) ON DELETE SET NULL,
  product_name_snapshot   TEXT NOT NULL,
  product_image_snapshot  TEXT NOT NULL,
  product_slug_snapshot   TEXT NOT NULL,
  quantity                INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_cents        INTEGER NOT NULL CHECK (unit_price_cents >= 0),
  line_weight_grams       INTEGER NOT NULL CHECK (line_weight_grams >= 0),
  line_total_cents        INTEGER NOT NULL CHECK (line_total_cents >= 0)
);

-- ── Order Item Batch Allocations (FEFO Traceability) ─────────
CREATE TABLE IF NOT EXISTS public.order_item_batch_allocations (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_item_id       UUID NOT NULL REFERENCES public.order_items(id) ON DELETE CASCADE,
  inventory_batch_id  UUID NOT NULL REFERENCES public.inventory_batches(id) ON DELETE RESTRICT,
  quantity            INTEGER NOT NULL CHECK (quantity > 0)
);

-- ── Saved Addresses ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.saved_addresses (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id  UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  label       TEXT NOT NULL,
  full_name   TEXT NOT NULL,
  phone       TEXT NOT NULL,
  street      TEXT NOT NULL,
  city        TEXT NOT NULL,
  state       TEXT NOT NULL,
  zip         TEXT NOT NULL,
  lat         DOUBLE PRECISION NOT NULL,
  lng         DOUBLE PRECISION NOT NULL,
  is_default  BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Wishlists ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.wishlists (
  profile_id  UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  product_id  UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (profile_id, product_id)
);

-- ── Support Messages ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.support_messages (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id  UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  name        TEXT NOT NULL,
  email       TEXT NOT NULL,
  subject     TEXT NOT NULL,
  message     TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'replied', 'closed')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Indexes ──────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_products_category_active
  ON public.products (category_id, is_active);
CREATE INDEX IF NOT EXISTS idx_products_temperature
  ON public.products (temperature_requirement);

CREATE INDEX IF NOT EXISTS idx_batches_fefo_sellable
  ON public.inventory_batches (product_id, expires_at ASC, id ASC)
  WHERE status = 'active' AND quantity_available > 0;
CREATE INDEX IF NOT EXISTS idx_inventory_product_expiry
  ON public.inventory_batches (product_id, expires_at);
CREATE INDEX IF NOT EXISTS idx_inventory_expires
  ON public.inventory_batches (expires_at);

CREATE INDEX IF NOT EXISTS idx_orders_profile_created
  ON public.orders (profile_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status_created
  ON public.orders (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_slot_active
  ON public.orders (delivery_slot_start, delivery_slot_end)
  WHERE status <> 'cancelled';

CREATE INDEX IF NOT EXISTS idx_order_items_order
  ON public.order_items (order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product
  ON public.order_items (product_id);
CREATE INDEX IF NOT EXISTS idx_order_items_batch
  ON public.order_items (inventory_batch_id);

CREATE INDEX IF NOT EXISTS idx_allocations_order_item
  ON public.order_item_batch_allocations (order_item_id);
CREATE INDEX IF NOT EXISTS idx_allocations_batch
  ON public.order_item_batch_allocations (inventory_batch_id);

CREATE INDEX IF NOT EXISTS idx_saved_addresses_profile
  ON public.saved_addresses (profile_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_saved_addresses_single_default
  ON public.saved_addresses (profile_id)
  WHERE is_default = TRUE;

CREATE INDEX IF NOT EXISTS idx_wishlists_product
  ON public.wishlists (product_id);

CREATE INDEX IF NOT EXISTS idx_support_messages_profile_created
  ON public.support_messages (profile_id, created_at DESC);

-- ── Updated-at Trigger ───────────────────────────────────────
CREATE OR REPLACE FUNCTION public.trigger_set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_profiles_updated_at ON public.profiles;
CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.trigger_set_updated_at();

DROP TRIGGER IF EXISTS set_categories_updated_at ON public.categories;
CREATE TRIGGER set_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.trigger_set_updated_at();

DROP TRIGGER IF EXISTS set_products_updated_at ON public.products;
CREATE TRIGGER set_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.trigger_set_updated_at();

DROP TRIGGER IF EXISTS set_inventory_batches_updated_at ON public.inventory_batches;
CREATE TRIGGER set_inventory_batches_updated_at
  BEFORE UPDATE ON public.inventory_batches
  FOR EACH ROW EXECUTE FUNCTION public.trigger_set_updated_at();

DROP TRIGGER IF EXISTS set_orders_updated_at ON public.orders;
CREATE TRIGGER set_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.trigger_set_updated_at();

-- ── Auth User -> Profile Trigger ─────────────────────────────
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(
      NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''),
      split_part(COALESCE(NEW.email, 'user'), '@', 1)
    ),
    'customer',
    COALESCE(NEW.raw_user_meta_data->>'phone', '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

REVOKE ALL ON FUNCTION public.handle_new_auth_user() FROM PUBLIC, anon, authenticated;

-- ── Sellable Inventory View (security_invoker) ───────────────
CREATE OR REPLACE VIEW public.product_sellable_inventory
WITH (security_invoker = true) AS
SELECT
  p.id AS product_id,
  COALESCE(
    SUM(b.quantity_available) FILTER (
      WHERE b.status = 'active' AND b.expires_at > NOW()
    ),
    0
  )::INTEGER AS inventory_available
FROM public.products p
LEFT JOIN public.inventory_batches b ON b.product_id = p.id
GROUP BY p.id;

-- ── Private Admin Helper (Non-Exposed Schema) ────────────────
CREATE SCHEMA IF NOT EXISTS private;

CREATE OR REPLACE FUNCTION private.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = (SELECT auth.uid())
      AND role = 'admin'
  );
$$;

REVOKE ALL ON SCHEMA private FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA private TO authenticated;
REVOKE ALL ON FUNCTION private.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.is_admin() TO authenticated;

-- ── Atomic FEFO Order Placement RPC (service_role only) ──────
CREATE OR REPLACE FUNCTION public.place_order_fefo(
  p_profile_id UUID,
  p_guest_token_hash TEXT,
  p_shipping_method public.shipping_method,
  p_payment_method public.payment_method,
  p_payment_instructions JSONB,
  p_subtotal_cents INTEGER,
  p_shipping_cents INTEGER,
  p_discount_cents INTEGER,
  p_total_cents INTEGER,
  p_distance_km NUMERIC,
  p_delivery_slot_start TIMESTAMPTZ,
  p_delivery_slot_end TIMESTAMPTZ,
  p_delivery_address JSONB,
  p_melting_estimate_minutes INTEGER,
  p_items JSONB
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_product_ids UUID[];
  v_slot_booked INTEGER;
  v_order_id UUID;
  v_order_item_id UUID;
  v_item RECORD;
  v_batch RECORD;
  v_available INTEGER;
  v_remaining INTEGER;
  v_take INTEGER;
  v_first_batch_id UUID;
BEGIN
  IF p_items IS NULL
     OR jsonb_typeof(p_items) <> 'array'
     OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'EMPTY_CART';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_items) AS elem
    WHERE COALESCE((elem->>'quantity')::INTEGER, 0) <= 0
  ) THEN
    RAISE EXCEPTION 'INVALID_QUANTITY';
  END IF;

  -- Serialize slot capacity check for the chosen delivery slot
  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtext(p_delivery_slot_start::TEXT)
  );

  SELECT COUNT(*)::INTEGER
  INTO v_slot_booked
  FROM public.orders
  WHERE delivery_slot_start = p_delivery_slot_start
    AND status <> 'cancelled';

  IF v_slot_booked >= 10 THEN
    RAISE EXCEPTION 'SLOT_FULL';
  END IF;

  -- Sort distinct product IDs deterministically to prevent deadlocks
  SELECT ARRAY(
    SELECT DISTINCT (elem->>'product_id')::UUID
    FROM jsonb_array_elements(p_items) AS elem
    ORDER BY 1
  )
  INTO v_product_ids;

  -- Lock candidate sellable batches in deterministic order (product_id, expires_at, id)
  PERFORM 1
  FROM public.inventory_batches
  WHERE product_id = ANY(v_product_ids)
    AND status = 'active'
    AND quantity_available > 0
    AND expires_at > NOW()
  ORDER BY product_id ASC, expires_at ASC, id ASC
  FOR UPDATE;

  -- Pre-validate total sellable stock per product before inserting anything
  FOR v_item IN
    SELECT
      (elem->>'product_id')::UUID AS product_id,
      SUM((elem->>'quantity')::INTEGER)::INTEGER AS quantity
    FROM jsonb_array_elements(p_items) AS elem
    GROUP BY (elem->>'product_id')::UUID
    ORDER BY (elem->>'product_id')::UUID ASC
  LOOP
    SELECT COALESCE(SUM(b.quantity_available), 0)::INTEGER
    INTO v_available
    FROM public.inventory_batches b
    WHERE b.product_id = v_item.product_id
      AND b.status = 'active'
      AND b.quantity_available > 0
      AND b.expires_at > NOW();

    IF v_available < v_item.quantity THEN
      RAISE EXCEPTION 'INSUFFICIENT_STOCK:%:%', v_item.product_id, v_available;
    END IF;
  END LOOP;

  -- Create order in pending status
  INSERT INTO public.orders (
    profile_id,
    guest_token_hash,
    status,
    shipping_method,
    payment_method,
    payment_instructions,
    subtotal_cents,
    shipping_cents,
    discount_cents,
    total_cents,
    distance_km,
    delivery_slot_start,
    delivery_slot_end,
    delivery_address,
    melting_estimate_minutes
  )
  VALUES (
    p_profile_id,
    p_guest_token_hash,
    'pending',
    p_shipping_method,
    p_payment_method,
    COALESCE(p_payment_instructions, '{}'::jsonb),
    p_subtotal_cents,
    p_shipping_cents,
    COALESCE(p_discount_cents, 0),
    p_total_cents,
    COALESCE(p_distance_km, 0),
    p_delivery_slot_start,
    p_delivery_slot_end,
    p_delivery_address,
    p_melting_estimate_minutes
  )
  RETURNING id INTO v_order_id;

  -- Insert order items and deduct batches in FEFO order
  FOR v_item IN
    SELECT
      (elem->>'product_id')::UUID AS product_id,
      SUM((elem->>'quantity')::INTEGER)::INTEGER AS quantity,
      MAX((elem->>'unit_price_cents')::INTEGER)::INTEGER AS unit_price_cents,
      SUM((elem->>'line_weight_grams')::INTEGER)::INTEGER AS line_weight_grams,
      SUM((elem->>'line_total_cents')::INTEGER)::INTEGER AS line_total_cents,
      MAX(elem->>'product_name_snapshot') AS product_name_snapshot,
      MAX(elem->>'product_image_snapshot') AS product_image_snapshot,
      MAX(elem->>'product_slug_snapshot') AS product_slug_snapshot
    FROM jsonb_array_elements(p_items) AS elem
    GROUP BY (elem->>'product_id')::UUID
    ORDER BY (elem->>'product_id')::UUID ASC
  LOOP
    INSERT INTO public.order_items (
      order_id,
      product_id,
      inventory_batch_id,
      product_name_snapshot,
      product_image_snapshot,
      product_slug_snapshot,
      quantity,
      unit_price_cents,
      line_weight_grams,
      line_total_cents
    )
    VALUES (
      v_order_id,
      v_item.product_id,
      NULL,
      v_item.product_name_snapshot,
      v_item.product_image_snapshot,
      v_item.product_slug_snapshot,
      v_item.quantity,
      v_item.unit_price_cents,
      v_item.line_weight_grams,
      v_item.line_total_cents
    )
    RETURNING id INTO v_order_item_id;

    v_remaining := v_item.quantity;
    v_first_batch_id := NULL;

    FOR v_batch IN
      SELECT id, quantity_available
      FROM public.inventory_batches
      WHERE product_id = v_item.product_id
        AND status = 'active'
        AND quantity_available > 0
        AND expires_at > NOW()
      ORDER BY expires_at ASC, id ASC
    LOOP
      EXIT WHEN v_remaining <= 0;

      v_take := LEAST(v_remaining, v_batch.quantity_available);
      IF v_first_batch_id IS NULL THEN
        v_first_batch_id := v_batch.id;
      END IF;

      UPDATE public.inventory_batches
      SET quantity_available = quantity_available - v_take,
          updated_at = NOW()
      WHERE id = v_batch.id;

      INSERT INTO public.order_item_batch_allocations (
        order_item_id,
        inventory_batch_id,
        quantity
      )
      VALUES (v_order_item_id, v_batch.id, v_take);

      v_remaining := v_remaining - v_take;
    END LOOP;

    IF v_remaining > 0 THEN
      RAISE EXCEPTION 'INSUFFICIENT_STOCK:%:%', v_item.product_id, v_item.quantity - v_remaining;
    END IF;

    UPDATE public.order_items
    SET inventory_batch_id = v_first_batch_id
    WHERE id = v_order_item_id;
  END LOOP;

  RETURN v_order_id;
END;
$$;

REVOKE ALL ON FUNCTION public.place_order_fefo(
  UUID,
  TEXT,
  public.shipping_method,
  public.payment_method,
  JSONB,
  INTEGER,
  INTEGER,
  INTEGER,
  INTEGER,
  NUMERIC,
  TIMESTAMPTZ,
  TIMESTAMPTZ,
  JSONB,
  INTEGER,
  JSONB
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.place_order_fefo(
  UUID,
  TEXT,
  public.shipping_method,
  public.payment_method,
  JSONB,
  INTEGER,
  INTEGER,
  INTEGER,
  INTEGER,
  NUMERIC,
  TIMESTAMPTZ,
  TIMESTAMPTZ,
  JSONB,
  INTEGER,
  JSONB
) TO service_role;

-- ── Atomic Cancel & Restock RPC (service_role only) ──────────
CREATE OR REPLACE FUNCTION public.cancel_order_and_restock(
  p_order_id UUID,
  p_is_admin BOOLEAN,
  p_profile_id UUID,
  p_guest_token_hash TEXT
)
RETURNS public.order_status
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_alloc RECORD;
BEGIN
  SELECT *
  INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'ORDER_NOT_FOUND';
  END IF;

  IF NOT (
    COALESCE(p_is_admin, FALSE) = TRUE
    OR (p_profile_id IS NOT NULL AND v_order.profile_id = p_profile_id)
    OR (p_guest_token_hash IS NOT NULL AND v_order.guest_token_hash = p_guest_token_hash)
  ) THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;

  IF NOT COALESCE(p_is_admin, FALSE) THEN
    IF v_order.status <> 'pending' THEN
      RAISE EXCEPTION 'INVALID_STATUS_TRANSITION';
    END IF;
  ELSE
    IF v_order.status NOT IN ('pending', 'paid', 'packed', 'shipped') THEN
      RAISE EXCEPTION 'INVALID_STATUS_TRANSITION';
    END IF;
  END IF;

  UPDATE public.orders
  SET status = 'cancelled',
      updated_at = NOW()
  WHERE id = p_order_id;

  -- Cold-chain food safety: only restock if not yet shipped
  IF v_order.status IN ('pending', 'paid', 'packed') THEN
    FOR v_alloc IN
      SELECT a.inventory_batch_id, SUM(a.quantity)::INTEGER AS restore_qty
      FROM public.order_item_batch_allocations a
      JOIN public.order_items oi ON oi.id = a.order_item_id
      JOIN public.inventory_batches b ON b.id = a.inventory_batch_id
      WHERE oi.order_id = p_order_id
        AND b.status <> 'written_off'
      GROUP BY a.inventory_batch_id
      ORDER BY a.inventory_batch_id ASC
    LOOP
      UPDATE public.inventory_batches
      SET quantity_available = quantity_available + v_alloc.restore_qty,
          updated_at = NOW()
      WHERE id = v_alloc.inventory_batch_id
        AND status <> 'written_off';
    END LOOP;
  END IF;

  RETURN 'cancelled'::public.order_status;
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_order_and_restock(UUID, BOOLEAN, UUID, TEXT)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_order_and_restock(UUID, BOOLEAN, UUID, TEXT)
  TO service_role;

-- ── Row-Level Security (RLS) ─────────────────────────────────
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_item_batch_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;

-- categories: separate anon vs authenticated SELECT to avoid private schema call for anon
DROP POLICY IF EXISTS "categories_select_anon" ON public.categories;
CREATE POLICY "categories_select_anon"
  ON public.categories FOR SELECT
  TO anon
  USING (is_active = TRUE);

DROP POLICY IF EXISTS "categories_select_authenticated" ON public.categories;
CREATE POLICY "categories_select_authenticated"
  ON public.categories FOR SELECT
  TO authenticated
  USING (is_active = TRUE OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "categories_insert_admin" ON public.categories;
CREATE POLICY "categories_insert_admin"
  ON public.categories FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "categories_update_admin" ON public.categories;
CREATE POLICY "categories_update_admin"
  ON public.categories FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "categories_delete_admin" ON public.categories;
CREATE POLICY "categories_delete_admin"
  ON public.categories FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- products: separate anon vs authenticated SELECT
DROP POLICY IF EXISTS "products_select_anon" ON public.products;
CREATE POLICY "products_select_anon"
  ON public.products FOR SELECT
  TO anon
  USING (is_active = TRUE);

DROP POLICY IF EXISTS "products_select_authenticated" ON public.products;
CREATE POLICY "products_select_authenticated"
  ON public.products FOR SELECT
  TO authenticated
  USING (is_active = TRUE OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "products_insert_admin" ON public.products;
CREATE POLICY "products_insert_admin"
  ON public.products FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "products_update_admin" ON public.products;
CREATE POLICY "products_update_admin"
  ON public.products FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "products_delete_admin" ON public.products;
CREATE POLICY "products_delete_admin"
  ON public.products FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- inventory_batches: admin only (public aggregates read server-only via service_role)
DROP POLICY IF EXISTS "inventory_batches_select_admin" ON public.inventory_batches;
CREATE POLICY "inventory_batches_select_admin"
  ON public.inventory_batches FOR SELECT
  TO authenticated
  USING ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "inventory_batches_insert_admin" ON public.inventory_batches;
CREATE POLICY "inventory_batches_insert_admin"
  ON public.inventory_batches FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "inventory_batches_update_admin" ON public.inventory_batches;
CREATE POLICY "inventory_batches_update_admin"
  ON public.inventory_batches FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "inventory_batches_delete_admin" ON public.inventory_batches;
CREATE POLICY "inventory_batches_delete_admin"
  ON public.inventory_batches FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- profiles: own or admin SELECT; own UPDATE prevents role escalation
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin"
  ON public.profiles FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = id OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "profiles_update_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_own_or_admin"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = id OR (SELECT private.is_admin()))
  WITH CHECK (
    (SELECT private.is_admin())
    OR (
      (SELECT auth.uid()) = id
      AND role = (SELECT p.role FROM public.profiles p WHERE p.id = (SELECT auth.uid()))
    )
  );

-- orders: member own or admin SELECT; admin UPDATE; INSERT/DELETE server-only
DROP POLICY IF EXISTS "orders_select_own_or_admin" ON public.orders;
CREATE POLICY "orders_select_own_or_admin"
  ON public.orders FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = profile_id OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "orders_update_admin" ON public.orders;
CREATE POLICY "orders_update_admin"
  ON public.orders FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

-- order_items: member own or admin SELECT
DROP POLICY IF EXISTS "order_items_select_own_or_admin" ON public.order_items;
CREATE POLICY "order_items_select_own_or_admin"
  ON public.order_items FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.orders o
      WHERE o.id = order_id
        AND (o.profile_id = (SELECT auth.uid()) OR (SELECT private.is_admin()))
    )
  );

-- order_item_batch_allocations: member own or admin SELECT
DROP POLICY IF EXISTS "order_item_batch_allocations_select_own_or_admin"
  ON public.order_item_batch_allocations;
CREATE POLICY "order_item_batch_allocations_select_own_or_admin"
  ON public.order_item_batch_allocations FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.order_items oi
      JOIN public.orders o ON o.id = oi.order_id
      WHERE oi.id = order_item_id
        AND (o.profile_id = (SELECT auth.uid()) OR (SELECT private.is_admin()))
    )
  );

-- saved_addresses: owner only
DROP POLICY IF EXISTS "saved_addresses_select_own" ON public.saved_addresses;
CREATE POLICY "saved_addresses_select_own"
  ON public.saved_addresses FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = profile_id);

DROP POLICY IF EXISTS "saved_addresses_insert_own" ON public.saved_addresses;
CREATE POLICY "saved_addresses_insert_own"
  ON public.saved_addresses FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = profile_id);

DROP POLICY IF EXISTS "saved_addresses_update_own" ON public.saved_addresses;
CREATE POLICY "saved_addresses_update_own"
  ON public.saved_addresses FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = profile_id)
  WITH CHECK ((SELECT auth.uid()) = profile_id);

DROP POLICY IF EXISTS "saved_addresses_delete_own" ON public.saved_addresses;
CREATE POLICY "saved_addresses_delete_own"
  ON public.saved_addresses FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = profile_id);

-- wishlists: owner only
DROP POLICY IF EXISTS "wishlists_select_own" ON public.wishlists;
CREATE POLICY "wishlists_select_own"
  ON public.wishlists FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = profile_id);

DROP POLICY IF EXISTS "wishlists_insert_own" ON public.wishlists;
CREATE POLICY "wishlists_insert_own"
  ON public.wishlists FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = profile_id);

DROP POLICY IF EXISTS "wishlists_delete_own" ON public.wishlists;
CREATE POLICY "wishlists_delete_own"
  ON public.wishlists FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = profile_id);

-- support_messages: owner or admin SELECT; admin UPDATE; INSERT server-only via /api/contact
DROP POLICY IF EXISTS "support_messages_select_own_or_admin" ON public.support_messages;
CREATE POLICY "support_messages_select_own_or_admin"
  ON public.support_messages FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = profile_id OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "support_messages_update_admin" ON public.support_messages;
CREATE POLICY "support_messages_update_admin"
  ON public.support_messages FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));
