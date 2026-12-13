# ColdFresh – Entity Relationship Diagram

```mermaid
erDiagram
    PROFILES ||--o{ ORDERS : "places (nullable for guest)"
    PROFILES ||--o{ SAVED_ADDRESSES : "saves"
    PROFILES ||--o{ WISHLISTS : "bookmarks"
    PROFILES ||--o{ SUPPORT_MESSAGES : "submits (nullable)"
    CATEGORIES ||--o{ PRODUCTS : "contains"
    PRODUCTS ||--o{ INVENTORY_BATCHES : "tracked in"
    PRODUCTS ||--o{ ORDER_ITEMS : "ordered in"
    PRODUCTS ||--o{ WISHLISTS : "wishlisted"
    ORDERS ||--o{ ORDER_ITEMS : "has lines"
    ORDER_ITEMS ||--o{ ORDER_ITEM_BATCH_ALLOCATIONS : "allocated from"
    INVENTORY_BATCHES ||--o{ ORDER_ITEM_BATCH_ALLOCATIONS : "deducted by"

    PROFILES {
        uuid id PK "FK -> auth.users(id)"
        text email UK
        text full_name
        user_role role
        text phone
        text avatar_url
        timestamptz created_at
        timestamptz updated_at
    }

    CATEGORIES {
        uuid id PK
        text slug UK
        text name
        text description
        text image_url
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    PRODUCTS {
        uuid id PK
        uuid category_id FK
        text slug UK
        text name
        text description
        text image_url
        integer price_cents
        integer weight_grams
        temperature_requirement temperature_requirement
        text_array diet_tags
        boolean is_flash_sale
        timestamptz flash_sale_ends_at
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    INVENTORY_BATCHES {
        uuid id PK
        uuid product_id FK
        text batch_code UK
        integer quantity_available
        batch_status status "active|quarantined|written_off"
        text status_reason
        timestamptz received_at
        timestamptz expires_at
        numeric storage_temp_c
        text warehouse_location
        timestamptz updated_at
    }

    ORDERS {
        uuid id PK
        uuid profile_id FK "NULLABLE for guest"
        text guest_token_hash "NULLABLE"
        order_status status
        shipping_method shipping_method
        payment_method payment_method
        jsonb payment_instructions
        integer subtotal_cents
        integer shipping_cents
        integer discount_cents
        integer total_cents
        numeric distance_km
        timestamptz delivery_slot_start
        timestamptz delivery_slot_end
        jsonb delivery_address
        integer melting_estimate_minutes
        timestamptz created_at
        timestamptz updated_at
    }

    ORDER_ITEMS {
        uuid id PK
        uuid order_id FK
        uuid product_id FK
        uuid inventory_batch_id FK "primary earliest batch"
        text product_name_snapshot
        text product_image_snapshot
        text product_slug_snapshot
        integer quantity
        integer unit_price_cents
        integer line_weight_grams
        integer line_total_cents
    }

    ORDER_ITEM_BATCH_ALLOCATIONS {
        uuid id PK
        uuid order_item_id FK
        uuid inventory_batch_id FK
        integer quantity
    }

    SAVED_ADDRESSES {
        uuid id PK
        uuid profile_id FK
        text label
        text full_name
        text phone
        text street
        text city
        text state
        text zip
        double_precision lat
        double_precision lng
        boolean is_default
        timestamptz created_at
    }

    WISHLISTS {
        uuid profile_id PK,FK
        uuid product_id PK,FK
        timestamptz created_at
    }

    SUPPORT_MESSAGES {
        uuid id PK
        uuid profile_id FK "NULLABLE"
        text name
        text email
        text subject
        text message
        text status "open|replied|closed"
        timestamptz created_at
    }
```

## Key Relationships

| From | To | Type | Notes |
| --- | --- | --- | --- |
| `auth.users` | `profiles` | 1 : 1 | Trigger `handle_new_auth_user()` inserts `role = 'customer'` |
| `categories` | `products` | 1 : N | A category has many products |
| `products` | `inventory_batches` | 1 : N | Each product can have multiple FEFO batches |
| `profiles` | `orders` | 1 : N | Nullable `profile_id` allows guest orders via `guest_token_hash` |
| `orders` | `order_items` | 1 : N | Line items store product name/image/slug snapshots |
| `order_items` | `order_item_batch_allocations` | 1 : N | Exact FEFO batch deduction & restock traceability |
| `profiles` | `saved_addresses` | 1 : N | Partial unique index ensures at most 1 `is_default = TRUE` |
| `profiles` | `wishlists` | M : N | Composite PK `(profile_id, product_id)` with `products` |
| `profiles` | `support_messages` | 1 : N | Nullable `profile_id` supports anonymous & member messages |

## Notable Design Decisions

- **Price unit (`price_cents`)**: Integer `1 = Rp 100` across DB and domain types; rendered via `formatPrice()`.
- **Sellable inventory view**: `public.product_sellable_inventory WITH (security_invoker = true)` aggregates active, non-expired batch quantities.
- **Atomic FEFO & Restock**: `public.place_order_fefo` and `public.cancel_order_and_restock` (`SECURITY DEFINER`, `SET search_path = ''`) are restricted exclusively to `service_role`.
- **RLS & Private Admin Helper**: `private.is_admin()` lives in an unexposed schema; `anon` and `authenticated` policies are separated to avoid schema privilege errors.
