import { MOCK_CATEGORIES } from "@/lib/mock/categories";
import { MOCK_INVENTORY_BATCHES } from "@/lib/mock/inventory-batches";
import { MOCK_ORDERS } from "@/lib/mock/orders";
import { MOCK_PRODUCTS } from "@/lib/mock/products";
import { MOCK_USERS } from "@/lib/mock/users";
import type {
  BatchAllocation,
  Category,
  InventoryBatch,
  Order,
  Product,
  SavedAddress,
  SupportMessage,
  UserProfile,
} from "@/types/domain";

export const MOCK_DB_STORAGE_KEY = "coldfresh-mock-db-v1";
const MOCK_DB_VERSION = 1;

export interface MockDatabase {
  version: number;
  products: Product[];
  categories: Category[];
  batches: InventoryBatch[];
  orders: Order[];
  allocations: BatchAllocation[];
  users: UserProfile[];
  addresses: SavedAddress[];
  wishlists: Record<string, string[]>;
  messages: SupportMessage[];
}

function deepClone<T>(value: T): T {
  if (typeof structuredClone === "function") {
    return structuredClone(value);
  }
  return JSON.parse(JSON.stringify(value)) as T;
}

export function createInitialMockDb(): MockDatabase {
  const orders = deepClone(MOCK_ORDERS);
  const allocations: BatchAllocation[] = [];
  for (const order of orders) {
    for (const item of order.items) {
      if (item.batchAllocations) {
        allocations.push(...deepClone(item.batchAllocations));
      }
    }
  }

  return {
    version: MOCK_DB_VERSION,
    products: deepClone(MOCK_PRODUCTS),
    categories: deepClone(MOCK_CATEGORIES),
    batches: deepClone(MOCK_INVENTORY_BATCHES),
    orders,
    allocations,
    users: deepClone(MOCK_USERS),
    addresses: [
      {
        id: "addr-001",
        profileId: "user-002",
        label: "Rumah",
        fullName: "Sari Wulandari",
        phone: "081300020200",
        street: "Jl. Sudirman No. 123",
        city: "Jakarta Selatan",
        state: "DKI Jakarta",
        zip: "12190",
        lat: -6.2088,
        lng: 106.8456,
        isDefault: true,
        createdAt: new Date(Date.now() - 10 * 86_400_000).toISOString(),
      },
    ],
    wishlists: {},
    messages: [],
  };
}

let nodeSingletonDb: MockDatabase | null = null;

function hasBrowserStorage(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.localStorage !== "undefined"
  );
}

function writeBrowserDb(db: MockDatabase): void {
  if (!hasBrowserStorage()) return;
  try {
    window.localStorage.setItem(MOCK_DB_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function readMockDb(): MockDatabase {
  if (hasBrowserStorage()) {
    try {
      const raw = window.localStorage.getItem(MOCK_DB_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<MockDatabase>;
        if (
          parsed &&
          parsed.version === MOCK_DB_VERSION &&
          Array.isArray(parsed.products) &&
          Array.isArray(parsed.categories) &&
          Array.isArray(parsed.batches) &&
          Array.isArray(parsed.orders)
        ) {
          return {
            version: MOCK_DB_VERSION,
            products: parsed.products,
            categories: parsed.categories,
            batches: parsed.batches,
            orders: parsed.orders,
            allocations: Array.isArray(parsed.allocations) ? parsed.allocations : [],
            users: Array.isArray(parsed.users) ? parsed.users : deepClone(MOCK_USERS),
            addresses: Array.isArray(parsed.addresses) ? parsed.addresses : [],
            wishlists:
              parsed.wishlists && typeof parsed.wishlists === "object"
                ? parsed.wishlists
                : {},
            messages: Array.isArray(parsed.messages) ? parsed.messages : [],
          };
        }
      }
    } catch {
      // Corrupted JSON falls back to initial seed
    }
    const initial = createInitialMockDb();
    writeBrowserDb(initial);
    return initial;
  }

  if (!nodeSingletonDb) {
    nodeSingletonDb = createInitialMockDb();
  }
  return nodeSingletonDb;
}

export function mutateMockDb<T>(updater: (db: MockDatabase) => T): T {
  const db = readMockDb();
  const result = updater(db);
  if (hasBrowserStorage()) {
    writeBrowserDb(db);
  } else {
    nodeSingletonDb = db;
  }
  return result;
}

export function resetMockDb(): MockDatabase {
  const fresh = createInitialMockDb();
  if (hasBrowserStorage()) {
    writeBrowserDb(fresh);
  }
  nodeSingletonDb = fresh;
  return fresh;
}
