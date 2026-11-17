export type UnitDimension = 'MASS' | 'VOLUME' | 'COUNT' | 'TIME' | 'AREA' | 'LENGTH';

export type ItemBehavior = 'STOCKED_ARTICLE' | 'EXPENSE_ARTICLE' | 'SERVICE';

export type ItemDocumentType =
  | 'PURCHASE_RECEIPT'
  | 'DELIVERY_RECEIPT'
  | 'VALUATION'
  | 'INITIAL_STOCK'
  | 'CONSUMPTION'
  | 'COUNT_ADJUSTMENT'
  | 'RETURN_TO_PROVIDER'
  | 'REVERSAL';

export interface UnitOfMeasure {
  id: number;
  code: string;
  name: string;
  symbol: string;
  dimension: UnitDimension;
  dimensionLabel: string;
  factorToBase: number | null;
  isBase: boolean;
  isConvertible: boolean;
  isActive: boolean;
}

export interface ItemCategory {
  id: number;
  code: string;
  name: string;
  parentId: number | null;
  isActive: boolean;
  displayOrder: number;
  itemsCount: number;
}

export interface ItemCategoryOption extends ItemCategory {
  depth: number;
  path: string;
}

export interface ItemUnitRef {
  id: number;
  code: string;
  symbol: string;
  name: string;
  isConvertible: boolean;
}

export interface ItemCategoryRef {
  id: number;
  name: string;
  path: string;
}

export interface ItemPresentation {
  id: number;
  itemId: number;
  name: string;
  factorToItemUnit: number;
  isActive: boolean;
}

export interface ItemLastPurchase {
  fiscalDocumentId: number;
  label: string;
  issuedAt: string;
  unitPrice: string;
  inputLabel: string;
}

export interface ItemProviderLink {
  providerId: number;
  name: string;
  cuit: string;
  leadTimeDays: number | null;
  isPreferred: boolean;
  lastPurchase: ItemLastPurchase | null;
}

export interface ProviderLinkPayload {
  provider_id: number;
  lead_time_days: number | null;
  is_preferred: boolean;
}

export interface ItemStockSummary {
  quantity: string;
  unvaluedQuantity: string;
  value: string;
  hasNegative: boolean;
  hasCritical: boolean;
}

export interface StockItem {
  id: number;
  code: string;
  name: string;
  description: string | null;
  type: 'ARTICLE' | 'SERVICE';
  trackStock: boolean;
  behavior: ItemBehavior;
  isActive: boolean;
  unit: ItemUnitRef | null;
  category: ItemCategoryRef | null;
  presentationsCount: number;
  providersCount: number;
  stock: ItemStockSummary | null;
  lastVatRateId?: number | null;
}

export interface StockItemDetail extends StockItem {
  hasMovements: boolean;
  presentations: ItemPresentation[];
  providers: ItemProviderLink[];
}

export interface ItemFilters {
  behavior?: ItemBehavior;
  categoryId?: number;
  search?: string;
  includeInactive?: boolean;
}

export interface ItemPayload {
  name: string;
  behavior: ItemBehavior;
  unit_of_measure_id: number;
  item_category_id: number | null;
  code: string | null;
  description: string | null;
}

export interface WarehouseStock {
  warehouse: { id: number; name: string | null };
  quantity: string;
  unvaluedQuantity: string;
  valuedQuantity: string;
  averageUnitCost: string;
  value: string;
  criticalStock: string | null;
  isBelowCritical: boolean;
}

export interface PendingLot {
  warehouseId: number;
  deliveryNoteId: number;
  deliveryNoteLabel: string;
  issuedAt: string;
  quantity: string;
  remainingQuantity: string;
  consumedQuantity: string;
}

export interface ItemStockView {
  item: { id: number; name: string; unitSymbol: string | null; trackStock: boolean };
  warehouses: WarehouseStock[];
  openIncidents: StockIncident[];
  pendingLots: PendingLot[];
}

export interface StockIncident {
  id: number;
  type: 'NEGATIVE_BALANCE' | 'CRITICAL_STOCK' | 'COUNT_DISCREPANCY';
  typeLabel: string;
  resolvesItself: boolean;
  item?: { id: number; name: string };
  warehouse?: { id: number; name: string };
  detail: string;
  status: 'OPEN' | 'RESOLVED';
  resolution?: string | null;
  resolvedBy?: string | null;
  resolvedAt?: string | null;
  createdAt?: string;
}

export interface ItemDocumentLineMovement {
  id: number;
  direction: number;
  quantity: string;
  balanceAfter: string;
  averageCostAfter: string;
  unvaluedBalanceAfter: string;
}

export interface ItemDocumentLine {
  id: number;
  position: number;
  item: { id: number; name: string; unitSymbol: string };
  inputQuantity: string;
  inputLabel: string;
  quantity: string;
  inputUnitPrice: string | null;
  unitCost: string | null;
  totalCost: string;
  unvaluedQuantity: string;
  unabsorbedCost: string;
  countedQuantity: string | null;
  movement: ItemDocumentLineMovement | null;
}

export interface ItemDocument {
  id: number;
  number: number;
  type: string;
  typeLabel: string;
  occurredAt: string;
  warehouse?: { id: number; name: string };
  fiscalDocument?: { id: number; label: string } | null;
  batch: { id: number; name: string } | null;
  headsTreated: number | null;
  reverses?: { id: number; number: number } | null;
  reversedBy?: { id: number; number: number } | null;
  canReverse?: boolean;
  reversalRefusal?: string | null;
  reason?: string | null;
  notes: string | null;
  totalCost: string;
  createdBy?: string | null;
  createdAt?: string;
  lines?: ItemDocumentLine[];
  incidentsRaised: StockIncident[];
}

export interface ItemDocumentFilters {
  type?: ItemDocumentType | 'ALL';
  from?: string;
  to?: string;
}

export interface KardexRow {
  id: number;
  occurredAt: string;
  warehouse: string;
  documentId: number;
  documentNumber: number;
  documentType: string;
  documentTypeLabel: string;
  batch: string | null;
  fiscalDocument: {
    id: number;
    label: string;
    provider: string | null;
  } | null;
  /** 1 = in, -1 = out, 0 = valuation (Delivery C). */
  direction: 1 | 0 | -1 | number;
  quantity: string;
  unitCost: string | null;
  totalCost: string;
  balanceAfter: string;
  averageCostAfter: string;
  unvaluedQuantity: string;
  unvaluedBalanceAfter: string;
}

export interface BatchHistoryRow {
  source: 'CONSUMPTION' | 'FISCAL_DOCUMENT';
  lineId: number;
  occurredAt: string;
  itemName: string;
  behavior: ItemBehavior;
  category: string | null;
  quantity: string;
  unitSymbol: string;
  headsTreated: number;
  cost: string;
  pendingCostQuantity: string;
  costPerHead: string | null;
  reference: { kind: 'item_document' | 'fiscal_document'; id: number; label: string };
  voided: string | null;
}

export interface BatchConsumptionHistory {
  rows: BatchHistoryRow[];
  totalCost: string;
  costPerHead: string;
  byCategory: { category: string; cost: string }[];
  hasPendingCost: boolean;
}

export interface ConsumptionHeader {
  batchId: number | null;
  batchName: string | null;
  heads: string;
  occurredAt: string;
  notes: string;
}

export interface ConsumptionLine {
  key: string;
  itemId: number | null;
  inputQuantity: string;
  /** "u:12" (unit) or "p:5" (presentation). */
  inputSource: string;
}

export interface ConsumptionPayloadLine {
  item_id: number;
  input_quantity: string;
  input_unit_id: number | null;
  input_presentation_id: number | null;
}

export interface ConsumptionPayload {
  occurred_at: string;
  batch_id: number | null;
  heads_treated: number | null;
  notes: string | null;
  idempotency_key: string;
  lines: ConsumptionPayloadLine[];
}

export interface InitialStockLine {
  key: string;
  itemId: number | null;
  inputQuantity: string;
  /** "u:12" (unit) or "p:5" (presentation). */
  inputSource: string;
  unitPrice: string;
}

export interface InitialStockPayloadLine {
  item_id: number;
  input_quantity: string;
  input_unit_id: number | null;
  input_presentation_id: number | null;
  input_unit_price: string;
}

export interface InitialStockPayload {
  occurred_at: string;
  notes: string | null;
  idempotency_key: string;
  lines: InitialStockPayloadLine[];
}

export interface StockCountDraft {
  itemId: number | null;
  countedQuantity: string;
  /** "u:12" (unit) or "p:5" (presentation). */
  inputSource: string;
  occurredAt: string;
  reason: string;
}

export interface StockCountPayload {
  item_id: number;
  warehouse_id?: number | null;
  system_quantity_seen: string;
  counted_quantity: string;
  input_unit_id: number | null;
  input_presentation_id: number | null;
  reason: string | null;
  occurred_at: string;
  idempotency_key: string;
}
