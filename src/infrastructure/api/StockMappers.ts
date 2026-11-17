import {
  BatchConsumptionHistory,
  ItemCategory,
  ItemDocument,
  ItemDocumentLine,
  ItemPresentation,
  ItemProviderLink,
  ItemStockView,
  KardexRow,
  StockIncident,
  StockItem,
  StockItemDetail,
  UnitOfMeasure,
} from '../../core/stock/types';
import { errorMessage } from './ApiClient';

export function mapPresentation(raw: any): ItemPresentation {
  return {
    id: Number(raw.id),
    itemId: Number(raw.item_id),
    name: String(raw.name ?? ''),
    factorToItemUnit: Number(raw.factor_to_item_unit),
    isActive: Boolean(raw.is_active),
  };
}

export function mapCategory(raw: any): ItemCategory {
  return {
    id: Number(raw.id),
    code: String(raw.code ?? ''),
    name: String(raw.name ?? ''),
    parentId: raw.parent_id !== null && raw.parent_id !== undefined ? Number(raw.parent_id) : null,
    isActive: Boolean(raw.is_active),
    displayOrder: Number(raw.display_order ?? 0),
    itemsCount: Number(raw.items_count ?? 0),
  };
}

export function mapItem(raw: any): StockItem {
  return {
    id: Number(raw.id),
    code: String(raw.code ?? ''),
    name: String(raw.name ?? ''),
    description: raw.description ?? null,
    type: raw.type === 'SERVICE' ? 'SERVICE' : 'ARTICLE',
    trackStock: Boolean(raw.track_stock),
    behavior: raw.behavior ?? 'STOCKED_ARTICLE',
    isActive: Boolean(raw.is_active),
    unit: raw.unit
      ? {
          id: Number(raw.unit.id),
          code: String(raw.unit.code ?? ''),
          symbol: String(raw.unit.symbol ?? ''),
          name: String(raw.unit.name ?? ''),
          isConvertible: Boolean(raw.unit.is_convertible),
        }
      : null,
    category: raw.category
      ? {
          id: Number(raw.category.id),
          name: String(raw.category.name ?? ''),
          path: String(raw.category.path ?? raw.category.name ?? ''),
        }
      : null,
    presentationsCount: Number(raw.presentations_count ?? 0),
    providersCount: Number(raw.providers_count ?? 0),
    stock: raw.stock
      ? {
          quantity: String(raw.stock.quantity ?? '0.0000'),
          unvaluedQuantity: String(raw.stock.unvalued_quantity ?? '0.0000'),
          value: String(raw.stock.value ?? '0.0000'),
          hasNegative: Boolean(raw.stock.has_negative),
          hasCritical: Boolean(raw.stock.has_critical),
        }
      : null,
    lastVatRateId: raw.last_vat_rate_id ?? null,
  };
}

export function mapItemDetail(raw: any): StockItemDetail {
  return {
    ...mapItem(raw),
    hasMovements: Boolean(raw.has_movements),
    presentations: Array.isArray(raw.presentations) ? raw.presentations.map(mapPresentation) : [],
    providers: Array.isArray(raw.providers)
      ? raw.providers.map(
          (p: any): ItemProviderLink => ({
            providerId: Number(p.provider_id),
            name: String(p.name ?? ''),
            cuit: String(p.cuit ?? ''),
            leadTimeDays: p.lead_time_days ?? null,
            isPreferred: Boolean(p.is_preferred),
            lastPurchase: p.last_purchase
              ? {
                  fiscalDocumentId: Number(p.last_purchase.fiscal_document_id),
                  label: String(p.last_purchase.label ?? ''),
                  issuedAt: String(p.last_purchase.issued_at ?? ''),
                  unitPrice: String(p.last_purchase.unit_price ?? '0'),
                  inputLabel: String(p.last_purchase.input_label ?? ''),
                }
              : null,
          })
        )
      : [],
  };
}

export function mapUnit(raw: any): UnitOfMeasure {
  return {
    id: Number(raw.id),
    code: String(raw.code ?? ''),
    name: String(raw.name ?? ''),
    symbol: String(raw.symbol ?? ''),
    dimension: raw.dimension,
    dimensionLabel: String(raw.dimension_label ?? ''),
    factorToBase:
      raw.factor_to_base === null || raw.factor_to_base === undefined
        ? null
        : Number(raw.factor_to_base),
    isBase: Boolean(raw.is_base),
    isConvertible: Boolean(raw.is_convertible),
    isActive: Boolean(raw.is_active),
  };
}

export function mapIncident(raw: any): StockIncident {
  return {
    id: Number(raw.id),
    type: raw.type,
    typeLabel: String(raw.type_label ?? ''),
    resolvesItself: Boolean(raw.resolves_itself),
    item: raw.item ? { id: Number(raw.item.id), name: String(raw.item.name ?? '') } : undefined,
    warehouse: raw.warehouse
      ? { id: Number(raw.warehouse.id), name: String(raw.warehouse.name ?? '') }
      : undefined,
    detail: String(raw.detail ?? ''),
    status: raw.status,
    resolution: raw.resolution ?? null,
    resolvedBy: raw.resolved_by ?? null,
    resolvedAt: raw.resolved_at ?? null,
    createdAt: raw.created_at ?? undefined,
  };
}

export function mapItemStockView(raw: any): ItemStockView {
  return {
    item: {
      id: Number(raw.item?.id ?? 0),
      name: String(raw.item?.name ?? ''),
      unitSymbol: raw.item?.unit_symbol ?? null,
      trackStock: Boolean(raw.item?.track_stock),
    },
    warehouses: Array.isArray(raw.warehouses)
      ? raw.warehouses.map((w: any) => ({
          warehouse: { id: Number(w.warehouse?.id ?? 0), name: w.warehouse?.name ?? null },
          quantity: String(w.quantity ?? '0.0000'),
          unvaluedQuantity: String(w.unvalued_quantity ?? '0.0000'),
          valuedQuantity: String(w.valued_quantity ?? w.quantity ?? '0.0000'),
          averageUnitCost: String(w.average_unit_cost ?? '0.000000'),
          value: String(w.value ?? '0.0000'),
          criticalStock: w.critical_stock ?? null,
          isBelowCritical: Boolean(w.is_below_critical),
        }))
      : [],
    openIncidents: Array.isArray(raw.open_incidents) ? raw.open_incidents.map(mapIncident) : [],
    pendingLots: Array.isArray(raw.pending_lots)
      ? raw.pending_lots.map((l: any) => ({
          warehouseId: Number(l.warehouse_id ?? 0),
          deliveryNoteId: Number(l.delivery_note_id ?? 0),
          deliveryNoteLabel: String(l.delivery_note_label ?? ''),
          issuedAt: String(l.issued_at ?? ''),
          quantity: String(l.quantity ?? '0.0000'),
          remainingQuantity: String(l.remaining_quantity ?? '0.0000'),
          consumedQuantity: String(l.consumed_quantity ?? '0.0000'),
        }))
      : [],
  };
}

export function mapDocumentLine(raw: any): ItemDocumentLine {
  return {
    id: Number(raw.id),
    position: Number(raw.position ?? 0),
    item: {
      id: Number(raw.item?.id ?? 0),
      name: String(raw.item?.name ?? ''),
      unitSymbol: String(raw.item?.unit_symbol ?? ''),
    },
    inputQuantity: String(raw.input_quantity ?? '0.0000'),
    inputLabel: String(raw.input_label ?? ''),
    quantity: String(raw.quantity ?? '0.0000'),
    inputUnitPrice: raw.input_unit_price ?? null,
    unitCost: raw.unit_cost ?? null,
    totalCost: String(raw.total_cost ?? '0.0000'),
    unvaluedQuantity: String(raw.unvalued_quantity ?? '0.0000'),
    unabsorbedCost: String(raw.unabsorbed_cost ?? '0.0000'),
    countedQuantity: raw.counted_quantity ?? null,
    movement: raw.movement
      ? {
          id: Number(raw.movement.id),
          direction: Number(raw.movement.direction),
          quantity: String(raw.movement.quantity ?? '0.0000'),
          balanceAfter: String(raw.movement.balance_after ?? '0.0000'),
          averageCostAfter: String(raw.movement.average_cost_after ?? '0.000000'),
          unvaluedBalanceAfter: String(raw.movement.unvalued_balance_after ?? '0.0000'),
        }
      : null,
  };
}

export function mapDocument(raw: any): ItemDocument {
  return {
    id: Number(raw.id),
    number: Number(raw.number),
    type: String(raw.type ?? ''),
    typeLabel: String(raw.type_label ?? ''),
    occurredAt: String(raw.occurred_at ?? ''),
    warehouse: raw.warehouse
      ? { id: Number(raw.warehouse.id), name: String(raw.warehouse.name ?? '') }
      : undefined,
    fiscalDocument: raw.fiscal_document
      ? { id: Number(raw.fiscal_document.id), label: String(raw.fiscal_document.label ?? '') }
      : null,
    batch: raw.batch ? { id: Number(raw.batch.id), name: String(raw.batch.name ?? '') } : null,
    headsTreated: raw.heads_treated ?? null,
    reverses: raw.reverses
      ? { id: Number(raw.reverses.id), number: Number(raw.reverses.number) }
      : null,
    reversedBy: raw.reversed_by
      ? { id: Number(raw.reversed_by.id), number: Number(raw.reversed_by.number) }
      : null,
    canReverse: Boolean(raw.can_reverse),
    reversalRefusal: raw.reversal_refusal ?? null,
    reason: raw.reason ?? null,
    notes: raw.notes ?? null,
    totalCost: String(raw.total_cost ?? '0.0000'),
    createdBy: raw.created_by ?? null,
    createdAt: raw.created_at ?? undefined,
    lines: Array.isArray(raw.lines) ? raw.lines.map(mapDocumentLine) : undefined,
    incidentsRaised: Array.isArray(raw.incidents_raised)
      ? raw.incidents_raised.map(mapIncident)
      : [],
  };
}

export function mapKardexRow(raw: any): KardexRow {
  return {
    id: Number(raw.id),
    occurredAt: String(raw.occurred_at ?? ''),
    warehouse: String(raw.warehouse ?? 'MAIN'),
    documentId: Number(raw.document_id ?? 0),
    documentNumber: Number(raw.document_number ?? 0),
    documentType: String(raw.document_type ?? ''),
    documentTypeLabel: String(raw.document_type_label ?? ''),
    batch: raw.batch ?? null,
    fiscalDocument: raw.fiscal_document
      ? {
          id: Number(raw.fiscal_document.id),
          label: String(raw.fiscal_document.label ?? ''),
          provider: raw.fiscal_document.provider ?? null,
        }
      : null,
    direction: Number(raw.direction ?? 1),
    quantity: String(raw.quantity ?? '0.0000'),
    unitCost: raw.unit_cost ?? null,
    totalCost: String(raw.total_cost ?? '0.0000'),
    balanceAfter: String(raw.balance_after ?? '0.0000'),
    averageCostAfter: String(raw.average_cost_after ?? '0.000000'),
    unvaluedQuantity: String(raw.unvalued_quantity ?? '0.0000'),
    unvaluedBalanceAfter: String(raw.unvalued_balance_after ?? '0.0000'),
  };
}

export function mapBatchHistory(raw: any): BatchConsumptionHistory {
  return {
    rows: Array.isArray(raw.rows)
      ? raw.rows.map((r: any) => ({
          source: r.source,
          lineId: Number(r.line_id),
          occurredAt: String(r.occurred_at ?? ''),
          itemName: String(r.item_name ?? ''),
          behavior: r.behavior,
          category: r.category ?? null,
          quantity: String(r.quantity ?? '0.0000'),
          unitSymbol: String(r.unit_symbol ?? ''),
          headsTreated: Number(r.heads_treated ?? 0),
          cost: String(r.cost ?? '0.0000'),
          pendingCostQuantity: String(r.pending_cost_quantity ?? '0.0000'),
          costPerHead: r.cost_per_head ?? null,
          reference: {
            kind: r.reference?.kind ?? 'item_document',
            id: Number(r.reference?.id ?? 0),
            label: String(r.reference?.label ?? ''),
          },
          voided: r.voided ?? null,
        }))
      : [],
    totalCost: String(raw.total_cost ?? '0.0000'),
    costPerHead: String(raw.cost_per_head ?? '0.0000'),
    byCategory: Array.isArray(raw.by_category) ? raw.by_category : [],
    hasPendingCost: Boolean(raw.has_pending_cost),
  };
}

export function readStockApiErrors(
  error: unknown,
  fallback = 'No se pudo registrar la operación de stock.'
): { fields: Record<string, string>; domain: string | null } {
  const data = (error as { response?: { data?: { message?: string; errors?: Record<string, string[]> } } })
    ?.response?.data;
  const fields: Record<string, string> = {};
  let domain: string | null = null;

  Object.entries(data?.errors ?? {}).forEach(([key, messages]) => {
    if (key === 'domain') {
      domain = messages[0] ?? null;
    } else {
      fields[key] = messages[0] ?? '';
    }
  });

  if (!domain && Object.keys(fields).length === 0) {
    domain = data?.message ?? errorMessage(error) ?? fallback;
  }

  return { fields, domain };
}
