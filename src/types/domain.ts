// ─── Temperature & Diet Enums ────────────────────────────
export type TemperatureRequirement = "frozen" | "chilled" | "ambient";
export type DietTag = "vegan" | "keto" | "gluten_free" | "high_protein" | "halal";

// ─── Category ────────────────────────────────────────────
export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  imageUrl: string;
  isActive: boolean;
}

// ─── Product ─────────────────────────────────────────────
export interface Product {
  id: string;
  slug: string;
  categoryId: string;
  name: string;
  description: string;
  imageUrl: string;
  priceCents: number;
  weightGrams: number;
  temperatureRequirement: TemperatureRequirement;
  dietTags: DietTag[];
  inventoryAvailable: number;
  flashSaleEndsAt?: string | null;
  isActive: boolean;
  createdAt: string;
}

// ─── Inventory Batch ─────────────────────────────────────
export type BatchStatus = "active" | "quarantined" | "written_off";

export interface InventoryBatch {
  id: string;
  productId: string;
  batchCode: string;
  quantityAvailable: number;
  status: BatchStatus;
  statusReason?: string | null;
  receivedAt: string;
  expiresAt: string;
  storageTempC: number;
  warehouseLocation: string;
  updatedAt?: string;
}

// ─── Cart ────────────────────────────────────────────────
export interface CartItem {
  productId: string;
  qty: number;
  unitPriceCents: number;
  unitWeightGrams: number;
  temperatureRequirement: TemperatureRequirement;
  name: string;
  imageUrl: string;
  slug: string;
  brand?: string;
}

export type ShippingMethod = "standard" | "express" | "priority_cold";

export interface CartState {
  items: CartItem[];
  promoCode: string | null;
  addItem: (product: Product, qty?: number) => void;
  updateQty: (productId: string, qty: number, maxStock?: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  applyPromo: (code: string) => { ok: boolean; message: string };
  clearPromo: () => void;
  subtotalCents: () => number;
  discountCents: () => number;
  totalWeightGrams: () => number;
  totalItems: () => number;
  shippingCents: (method: ShippingMethod, distanceKm?: number) => number;
}

// ─── Catalog Filters ─────────────────────────────────────
export type SortOption = "featured" | "price_asc" | "price_desc" | "newest";
export type ViewMode = "grid" | "list";

export interface CatalogFilters {
  query?: string;
  categoryIds: string[];
  minPriceCents?: number;
  maxPriceCents?: number;
  temperature?: TemperatureRequirement[];
  dietTags?: DietTag[];
  inStockOnly?: boolean;
  sortBy: SortOption;
  viewMode: ViewMode;
}

// ─── Order ───────────────────────────────────────────────
export type OrderStatus = "pending" | "paid" | "packed" | "shipped" | "delivered" | "cancelled";

export interface DeliveryAddress {
  fullName: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  phone: string;
  lat?: number;
  lng?: number;
}

export interface DeliverySlot {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  capacity: number;
  booked: number;
}

export interface PaymentInstructions {
  method: PaymentMethod;
  type: "va" | "qris" | "ewallet" | "card";
  bankName?: string;
  accountNumber?: string;
  qrPayload?: string;
  referenceCode?: string;
  expiresAt: string;
  instructions: string[];
}

export interface BatchAllocation {
  id: string;
  orderItemId: string;
  inventoryBatchId: string;
  quantity: number;
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  inventoryBatchId?: string | null;
  productNameSnapshot: string;
  productImageSnapshot: string;
  productSlugSnapshot: string;
  quantity: number;
  unitPriceCents: number;
  lineWeightGrams: number;
  lineTotalCents: number;
  batchAllocations?: BatchAllocation[];
}

export interface Order {
  id: string;
  profileId: string | null;
  guestTokenHash?: string | null;
  status: OrderStatus;
  shippingMethod: ShippingMethod;
  paymentMethod: PaymentMethod;
  paymentInstructions?: PaymentInstructions | null;
  subtotalCents: number;
  shippingCents: number;
  discountCents: number;
  totalCents: number;
  distanceKm: number;
  deliverySlotStart: string;
  deliverySlotEnd: string;
  deliveryAddress: DeliveryAddress;
  meltingEstimateMinutes: number;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
}

// ─── User / Profile / Retention ──────────────────────────
export type UserRole = "admin" | "customer";

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  phone: string;
  avatarUrl?: string;
}

export interface SavedAddress {
  id: string;
  profileId: string;
  label: string;
  fullName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  lat: number;
  lng: number;
  isDefault: boolean;
  createdAt: string;
}

export type SupportMessageStatus = "open" | "replied" | "closed";

export interface SupportMessage {
  id: string;
  profileId: string | null;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: SupportMessageStatus;
  createdAt: string;
}

// ─── Flash Sale ──────────────────────────────────────────
export interface FlashSale {
  id: string;
  productId: string;
  originalPriceCents: number;
  salePriceCents: number;
  endsAt: string;
  label: string;
}

// ─── Auth State ──────────────────────────────────────────
export interface AuthState {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isHydrated?: boolean;
  setUser?: (user: UserProfile | null) => void;
  login: (email: string) => void;
  logout: () => void;
  switchRole: (role: UserRole) => void;
}

// ─── UI State ────────────────────────────────────────────
export interface UiState {
  filters: CatalogFilters;
  viewMode: ViewMode;
  cartOpen: boolean;
  mobileNavOpen: boolean;
  setFilters: (filters: Partial<CatalogFilters>) => void;
  setViewMode: (mode: ViewMode) => void;
  toggleCart: () => void;
  toggleMobileNav: () => void;
  resetFilters: () => void;
}

// ─── Checkout State ──────────────────────────────────────
export type CheckoutStep = 1 | 2 | 3 | 4;

export type PaymentMethod = "bca_va" | "mandiri_va" | "bni_va" | "bri_va" | "gopay" | "qris" | "credit_card";

export interface CheckoutState {
  step: CheckoutStep;
  shippingMethod: ShippingMethod;
  paymentMethod: PaymentMethod | null;
  deliverySlot: DeliverySlot | null;
  deliveryAddress: DeliveryAddress;
  setStep: (step: CheckoutStep) => void;
  setShippingMethod: (method: ShippingMethod) => void;
  setPaymentMethod: (method: PaymentMethod | null) => void;
  setDeliverySlot: (slot: DeliverySlot | null) => void;
  setDeliveryAddress: (address: Partial<DeliveryAddress>) => void;
  reset: () => void;
}
