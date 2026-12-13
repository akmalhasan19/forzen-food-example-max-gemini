// Database-level types (mirrors Supabase PostgreSQL schema)

export type DbRole = "admin" | "customer";
export type DbTemperature = "frozen" | "chilled" | "ambient";
export type DbOrderStatus =
  | "pending"
  | "paid"
  | "packed"
  | "shipped"
  | "delivered"
  | "cancelled";
export type DbShippingMethod = "standard" | "express" | "priority_cold";
export type DbPaymentMethod =
  | "bca_va"
  | "mandiri_va"
  | "bni_va"
  | "bri_va"
  | "gopay"
  | "qris"
  | "credit_card";
export type DbBatchStatus = "active" | "quarantined" | "written_off";
export type DbSupportMessageStatus = "open" | "replied" | "closed";

export type DbProfile = {
  id: string;
  email: string;
  full_name: string;
  role: DbRole;
  phone: string;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
};

export type DbCategory = {
  id: string;
  slug: string;
  name: string;
  description: string;
  image_url: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type DbProduct = {
  id: string;
  category_id: string;
  slug: string;
  name: string;
  description: string;
  image_url: string;
  price_cents: number;
  weight_grams: number;
  temperature_requirement: DbTemperature;
  diet_tags: string[];
  is_flash_sale: boolean;
  flash_sale_ends_at: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type DbInventoryBatch = {
  id: string;
  product_id: string;
  batch_code: string;
  quantity_available: number;
  status: DbBatchStatus;
  status_reason: string | null;
  received_at: string;
  expires_at: string;
  storage_temp_c: number;
  warehouse_location: string;
  updated_at: string;
};

export type DbOrder = {
  id: string;
  profile_id: string | null;
  guest_token_hash: string | null;
  status: DbOrderStatus;
  shipping_method: DbShippingMethod;
  payment_method: DbPaymentMethod;
  payment_instructions: Record<string, unknown>;
  subtotal_cents: number;
  shipping_cents: number;
  discount_cents: number;
  total_cents: number;
  distance_km: number;
  delivery_slot_start: string;
  delivery_slot_end: string;
  delivery_address: Record<string, unknown>;
  melting_estimate_minutes: number;
  created_at: string;
  updated_at: string;
};

export type DbOrderItem = {
  id: string;
  order_id: string;
  product_id: string;
  inventory_batch_id: string | null;
  product_name_snapshot: string;
  product_image_snapshot: string;
  product_slug_snapshot: string;
  quantity: number;
  unit_price_cents: number;
  line_weight_grams: number;
  line_total_cents: number;
};

export type DbOrderItemBatchAllocation = {
  id: string;
  order_item_id: string;
  inventory_batch_id: string;
  quantity: number;
};

export type DbSavedAddress = {
  id: string;
  profile_id: string;
  label: string;
  full_name: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  lat: number;
  lng: number;
  is_default: boolean;
  created_at: string;
};

export type DbWishlist = {
  profile_id: string;
  product_id: string;
  created_at: string;
};

export type DbSupportMessage = {
  id: string;
  profile_id: string | null;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: DbSupportMessageStatus;
  created_at: string;
};

export type DbProductSellableInventory = {
  product_id: string;
  inventory_available: number;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: DbProfile;
        Insert: {
          id: string;
          email: string;
          full_name: string;
          role?: DbRole;
          phone?: string;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          email?: string;
          full_name?: string;
          role?: DbRole;
          phone?: string;
          avatar_url?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      categories: {
        Row: DbCategory;
        Insert: {
          id?: string;
          slug: string;
          name: string;
          description?: string;
          image_url?: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          slug?: string;
          name?: string;
          description?: string;
          image_url?: string;
          is_active?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      products: {
        Row: DbProduct;
        Insert: {
          id?: string;
          category_id: string;
          slug: string;
          name: string;
          description?: string;
          image_url?: string;
          price_cents: number;
          weight_grams: number;
          temperature_requirement?: DbTemperature;
          diet_tags?: string[];
          is_flash_sale?: boolean;
          flash_sale_ends_at?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          category_id?: string;
          slug?: string;
          name?: string;
          description?: string;
          image_url?: string;
          price_cents?: number;
          weight_grams?: number;
          temperature_requirement?: DbTemperature;
          diet_tags?: string[];
          is_flash_sale?: boolean;
          flash_sale_ends_at?: string | null;
          is_active?: boolean;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      inventory_batches: {
        Row: DbInventoryBatch;
        Insert: {
          id?: string;
          product_id: string;
          batch_code: string;
          quantity_available: number;
          status?: DbBatchStatus;
          status_reason?: string | null;
          received_at?: string;
          expires_at: string;
          storage_temp_c: number;
          warehouse_location?: string;
          updated_at?: string;
        };
        Update: {
          product_id?: string;
          batch_code?: string;
          quantity_available?: number;
          status?: DbBatchStatus;
          status_reason?: string | null;
          received_at?: string;
          expires_at?: string;
          storage_temp_c?: number;
          warehouse_location?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "inventory_batches_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      orders: {
        Row: DbOrder;
        Insert: {
          id?: string;
          profile_id?: string | null;
          guest_token_hash?: string | null;
          status?: DbOrderStatus;
          shipping_method?: DbShippingMethod;
          payment_method: DbPaymentMethod;
          payment_instructions?: Record<string, unknown>;
          subtotal_cents: number;
          shipping_cents: number;
          discount_cents?: number;
          total_cents: number;
          distance_km?: number;
          delivery_slot_start: string;
          delivery_slot_end: string;
          delivery_address: Record<string, unknown>;
          melting_estimate_minutes?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          status?: DbOrderStatus;
          shipping_method?: DbShippingMethod;
          payment_method?: DbPaymentMethod;
          payment_instructions?: Record<string, unknown>;
          subtotal_cents?: number;
          shipping_cents?: number;
          discount_cents?: number;
          total_cents?: number;
          distance_km?: number;
          delivery_slot_start?: string;
          delivery_slot_end?: string;
          delivery_address?: Record<string, unknown>;
          melting_estimate_minutes?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "orders_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      order_items: {
        Row: DbOrderItem;
        Insert: {
          id?: string;
          order_id: string;
          product_id: string;
          inventory_batch_id?: string | null;
          product_name_snapshot: string;
          product_image_snapshot: string;
          product_slug_snapshot: string;
          quantity: number;
          unit_price_cents: number;
          line_weight_grams: number;
          line_total_cents: number;
        };
        Update: {
          inventory_batch_id?: string | null;
          product_name_snapshot?: string;
          product_image_snapshot?: string;
          product_slug_snapshot?: string;
          quantity?: number;
          unit_price_cents?: number;
          line_weight_grams?: number;
          line_total_cents?: number;
        };
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_inventory_batch_id_fkey";
            columns: ["inventory_batch_id"];
            isOneToOne: false;
            referencedRelation: "inventory_batches";
            referencedColumns: ["id"];
          },
        ];
      };
      order_item_batch_allocations: {
        Row: DbOrderItemBatchAllocation;
        Insert: {
          id?: string;
          order_item_id: string;
          inventory_batch_id: string;
          quantity: number;
        };
        Update: {
          quantity?: number;
        };
        Relationships: [
          {
            foreignKeyName: "order_item_batch_allocations_order_item_id_fkey";
            columns: ["order_item_id"];
            isOneToOne: false;
            referencedRelation: "order_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_item_batch_allocations_inventory_batch_id_fkey";
            columns: ["inventory_batch_id"];
            isOneToOne: false;
            referencedRelation: "inventory_batches";
            referencedColumns: ["id"];
          },
        ];
      };
      saved_addresses: {
        Row: DbSavedAddress;
        Insert: {
          id?: string;
          profile_id: string;
          label: string;
          full_name: string;
          phone: string;
          street: string;
          city: string;
          state: string;
          zip: string;
          lat: number;
          lng: number;
          is_default?: boolean;
          created_at?: string;
        };
        Update: {
          label?: string;
          full_name?: string;
          phone?: string;
          street?: string;
          city?: string;
          state?: string;
          zip?: string;
          lat?: number;
          lng?: number;
          is_default?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "saved_addresses_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      wishlists: {
        Row: DbWishlist;
        Insert: {
          profile_id: string;
          product_id: string;
          created_at?: string;
        };
        Update: {
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "wishlists_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "wishlists_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      support_messages: {
        Row: DbSupportMessage;
        Insert: {
          id?: string;
          profile_id?: string | null;
          name: string;
          email: string;
          subject: string;
          message: string;
          status?: DbSupportMessageStatus;
          created_at?: string;
        };
        Update: {
          status?: DbSupportMessageStatus;
        };
        Relationships: [
          {
            foreignKeyName: "support_messages_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      product_sellable_inventory: {
        Row: DbProductSellableInventory;
        Relationships: [];
      };
    };
    Functions: {
      place_order_fefo: {
        Args: {
          p_profile_id: string | null;
          p_guest_token_hash: string | null;
          p_shipping_method: DbShippingMethod;
          p_payment_method: DbPaymentMethod;
          p_payment_instructions: Record<string, unknown>;
          p_subtotal_cents: number;
          p_shipping_cents: number;
          p_discount_cents: number;
          p_total_cents: number;
          p_distance_km: number;
          p_delivery_slot_start: string;
          p_delivery_slot_end: string;
          p_delivery_address: Record<string, unknown>;
          p_melting_estimate_minutes: number;
          p_items: Array<{
            product_id: string;
            quantity: number;
            unit_price_cents: number;
            line_weight_grams: number;
            line_total_cents: number;
            product_name_snapshot: string;
            product_image_snapshot: string;
            product_slug_snapshot: string;
          }>;
        };
        Returns: string;
      };
      cancel_order_and_restock: {
        Args: {
          p_order_id: string;
          p_is_admin: boolean;
          p_profile_id: string | null;
          p_guest_token_hash: string | null;
        };
        Returns: DbOrderStatus;
      };
    };
    Enums: {
      user_role: DbRole;
      temperature_requirement: DbTemperature;
      order_status: DbOrderStatus;
      shipping_method: DbShippingMethod;
      payment_method: DbPaymentMethod;
      batch_status: DbBatchStatus;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
