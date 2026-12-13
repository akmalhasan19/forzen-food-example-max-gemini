import type { InventoryBatch } from "@/types/domain";

function daysFromNow(days: number): string {
  return new Date(Date.now() + days * 86_400_000).toISOString();
}

export const MOCK_INVENTORY_BATCHES: InventoryBatch[] = [
  { id: "batch-001", productId: "prod-001", batchCode: "GCB-2026-001", quantityAvailable: 45, status: "active", statusReason: null, receivedAt: daysFromNow(-20), expiresAt: daysFromNow(140), storageTempC: -18, warehouseLocation: "A-1-01" },
  { id: "batch-002", productId: "prod-002", batchCode: "BL-2026-001", quantityAvailable: 30, status: "active", statusReason: null, receivedAt: daysFromNow(-18), expiresAt: daysFromNow(110), storageTempC: -18, warehouseLocation: "A-1-02" },
  { id: "batch-003", productId: "prod-003", batchCode: "VPT-2026-001", quantityAvailable: 60, status: "active", statusReason: null, receivedAt: daysFromNow(-12), expiresAt: daysFromNow(180), storageTempC: -18, warehouseLocation: "A-2-01" },
  { id: "batch-004", productId: "prod-004", batchCode: "BC-2026-001", quantityAvailable: 25, status: "active", statusReason: null, receivedAt: daysFromNow(-15), expiresAt: daysFromNow(130), storageTempC: -18, warehouseLocation: "A-2-02" },
  { id: "batch-005", productId: "prod-005", batchCode: "WSF-2026-001", quantityAvailable: 20, status: "active", statusReason: null, receivedAt: daysFromNow(-25), expiresAt: daysFromNow(85), storageTempC: -22, warehouseLocation: "B-1-01" },
  { id: "batch-006", productId: "prod-006", batchCode: "JTS-2026-001", quantityAvailable: 35, status: "active", statusReason: null, receivedAt: daysFromNow(-22), expiresAt: daysFromNow(24), storageTempC: -20, warehouseLocation: "B-1-02" },
  { id: "batch-007", productId: "prod-007", batchCode: "CFS-2026-001", quantityAvailable: 50, status: "active", statusReason: null, receivedAt: daysFromNow(-10), expiresAt: daysFromNow(190), storageTempC: -18, warehouseLocation: "B-2-01" },
  { id: "batch-008", productId: "prod-008", batchCode: "GBB-2026-001", quantityAvailable: 40, status: "active", statusReason: null, receivedAt: daysFromNow(-14), expiresAt: daysFromNow(125), storageTempC: -18, warehouseLocation: "C-1-01" },
  { id: "batch-009", productId: "prod-009", batchCode: "CBT-2026-001", quantityAvailable: 3, status: "active", statusReason: null, receivedAt: daysFromNow(-30), expiresAt: daysFromNow(3), storageTempC: -18, warehouseLocation: "C-1-02" },
  { id: "batch-010", productId: "prod-010", batchCode: "LKK-2026-001", quantityAvailable: 15, status: "active", statusReason: null, receivedAt: daysFromNow(-16), expiresAt: daysFromNow(95), storageTempC: -18, warehouseLocation: "C-2-01" },
  { id: "batch-011", productId: "prod-011", batchCode: "OMV-2026-001", quantityAvailable: 80, status: "active", statusReason: null, receivedAt: daysFromNow(-8), expiresAt: daysFromNow(220), storageTempC: -18, warehouseLocation: "D-1-01" },
  { id: "batch-012", productId: "prod-012", batchCode: "CR-2026-001", quantityAvailable: 55, status: "active", statusReason: null, receivedAt: daysFromNow(-19), expiresAt: daysFromNow(160), storageTempC: -18, warehouseLocation: "D-1-02" },
  { id: "batch-013", productId: "prod-013", batchCode: "SE-2026-001", quantityAvailable: 70, status: "active", statusReason: null, receivedAt: daysFromNow(-11), expiresAt: daysFromNow(185), storageTempC: -18, warehouseLocation: "D-2-01" },
  { id: "batch-014", productId: "prod-014", batchCode: "VBI-2026-001", quantityAvailable: 0, status: "active", statusReason: null, receivedAt: daysFromNow(-28), expiresAt: daysFromNow(60), storageTempC: -24, warehouseLocation: "E-1-01" },
  { id: "batch-015", productId: "prod-015", batchCode: "CLC-2026-001", quantityAvailable: 22, status: "active", statusReason: null, receivedAt: daysFromNow(-21), expiresAt: daysFromNow(18), storageTempC: -18, warehouseLocation: "E-1-02" },
  { id: "batch-016", productId: "prod-016", batchCode: "TFB-2026-001", quantityAvailable: 38, status: "active", statusReason: null, receivedAt: daysFromNow(-7), expiresAt: daysFromNow(240), storageTempC: -20, warehouseLocation: "E-2-01" },
  { id: "batch-017", productId: "prod-017", batchCode: "ASP-2026-001", quantityAvailable: 28, status: "active", statusReason: null, receivedAt: daysFromNow(-9), expiresAt: daysFromNow(270), storageTempC: -18, warehouseLocation: "F-1-01" },
  { id: "batch-018", productId: "prod-018", batchCode: "KMP-2026-001", quantityAvailable: 12, status: "active", statusReason: null, receivedAt: daysFromNow(-13), expiresAt: daysFromNow(105), storageTempC: -18, warehouseLocation: "F-1-02" },
  { id: "batch-019", productId: "prod-019", batchCode: "PW-2026-001", quantityAvailable: 42, status: "active", statusReason: null, receivedAt: daysFromNow(-6), expiresAt: daysFromNow(165), storageTempC: -18, warehouseLocation: "F-2-01" },
  { id: "batch-020", productId: "prod-020", batchCode: "VBP-2026-001", quantityAvailable: 18, status: "active", statusReason: null, receivedAt: daysFromNow(-10), expiresAt: daysFromNow(5), storageTempC: 2, warehouseLocation: "G-1-01" },
  // Expired batch sample (excluded from sellable stock)
  { id: "batch-021", productId: "prod-009", batchCode: "CBT-2026-EXP", quantityAvailable: 2, status: "active", statusReason: null, receivedAt: daysFromNow(-95), expiresAt: daysFromNow(-4), storageTempC: -18, warehouseLocation: "C-1-00" },
  // Quarantined batch sample (excluded from sellable stock)
  { id: "batch-022", productId: "prod-008", batchCode: "GBB-2026-Q01", quantityAvailable: 5, status: "quarantined", statusReason: "Inspeksi segel kemasan vakum", receivedAt: daysFromNow(-10), expiresAt: daysFromNow(120), storageTempC: -18, warehouseLocation: "C-1-03" },
  // Fresh Picks Unggulan batches
  { id: "batch-023", productId: "prod-021", batchCode: "SFP-2026-001", quantityAvailable: 35, status: "active", statusReason: null, receivedAt: daysFromNow(-1), expiresAt: daysFromNow(14), storageTempC: 2, warehouseLocation: "B-1-05" },
  { id: "batch-024", productId: "prod-022", batchCode: "DST-2026-001", quantityAvailable: 28, status: "active", statusReason: null, receivedAt: daysFromNow(-1), expiresAt: daysFromNow(18), storageTempC: 2, warehouseLocation: "C-1-05" },
  { id: "batch-025", productId: "prod-023", batchCode: "DAF-2026-001", quantityAvailable: 54, status: "active", statusReason: null, receivedAt: daysFromNow(-1), expiresAt: daysFromNow(12), storageTempC: 2, warehouseLocation: "C-2-05" },
  { id: "batch-026", productId: "prod-024", batchCode: "IKS-2026-001", quantityAvailable: 60, status: "active", statusReason: null, receivedAt: daysFromNow(-1), expiresAt: daysFromNow(10), storageTempC: 2, warehouseLocation: "B-2-05" },
];
