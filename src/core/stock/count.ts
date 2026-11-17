import { averageOf, convertPreview, inputOptions, inputSourcePayload } from './conversion';
import { dec, mul, round, toApi, ZERO } from './decimal';
import {
  ItemPresentation,
  StockCountDraft,
  StockCountPayload,
  StockItem,
  UnitOfMeasure,
} from './types';

export interface StockCountPreview {
  countedBase: bigint | null;
  systemBase: bigint;
  differenceBase: bigint | null;
  differenceValue: bigint | null;
  hasDiscrepancy: boolean;
  unitSymbol: string;
}

/**
 * Computes the live preview of a physical inventory count in the item's base unit,
 * including the monetary valuation of any difference at the current average cost.
 */
export function previewStockCount(
  draft: StockCountDraft,
  item: StockItem | undefined,
  units: UnitOfMeasure[],
  presentations: ItemPresentation[],
  systemSeenOverride?: string
): StockCountPreview {
  const systemBase = dec(systemSeenOverride ?? item?.stock?.quantity ?? '0') ?? 0n;
  const unitSymbol = item?.unit?.symbol || item?.unit?.name || 'u.';

  if (!item || !draft.inputSource) {
    return {
      countedBase: null,
      systemBase,
      differenceBase: null,
      differenceValue: null,
      hasDiscrepancy: false,
      unitSymbol,
    };
  }

  const parsedInput = dec(draft.countedQuantity);
  if (parsedInput === null || parsedInput < 0n) {
    return {
      countedBase: null,
      systemBase,
      differenceBase: null,
      differenceValue: null,
      hasDiscrepancy: false,
      unitSymbol,
    };
  }

  const options = inputOptions(item.unit?.id, units, presentations);
  const option = options.find((o) => o.value === draft.inputSource);
  const countedBase = convertPreview(draft.countedQuantity, option);

  if (countedBase === null) {
    return {
      countedBase: null,
      systemBase,
      differenceBase: null,
      differenceValue: null,
      hasDiscrepancy: false,
      unitSymbol,
    };
  }

  const differenceBase = countedBase - systemBase;
  const avg = averageOf(item);
  const differenceValue = avg !== null ? round(mul(differenceBase, avg), 2) : null;

  return {
    countedBase,
    systemBase,
    differenceBase,
    differenceValue,
    hasDiscrepancy: differenceBase !== ZERO,
    unitSymbol,
  };
}

export interface StockCountValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

/**
 * Validates a physical stock count draft before sending `POST /item-documents/counts`.
 * Note: counted_quantity >= 0 (a zero count is valid when the bin is empty).
 * When `hasDiscrepancy` is true, `reason` is mandatory (matching StockLedger::count).
 */
export function validateStockCountDraft(
  draft: StockCountDraft,
  todayIso: string = new Date().toISOString().slice(0, 10),
  hasDiscrepancy: boolean = false
): StockCountValidationResult {
  const errors: Record<string, string> = {};

  if (!draft.itemId) {
    errors.item_id = 'Elegí el artículo a recuentar.';
  }

  const qty = dec(draft.countedQuantity);
  if (!draft.countedQuantity.trim() || qty === null || qty < 0n) {
    errors.counted_quantity = 'Ingresá una cantidad contada mayor o igual a 0.';
  }

  if (!draft.inputSource) {
    errors.input_unit_id = 'Elegí la unidad o presentación contada.';
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.occurredAt)) {
    errors.occurred_at = 'Ingresá una fecha válida (AAAA-MM-DD).';
  } else if (draft.occurredAt.slice(0, 10) > todayIso) {
    errors.occurred_at = 'La fecha del recuento no puede ser futura.';
  }

  const trimmedReason = draft.reason.trim();
  if (hasDiscrepancy && !trimmedReason) {
    errors.reason = 'Hay una diferencia con el sistema: indicá el motivo del ajuste.';
  } else if (trimmedReason.length > 255) {
    errors.reason = 'El motivo no puede superar los 255 caracteres.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function buildStockCountPayload(
  draft: StockCountDraft,
  systemQuantitySeen: string,
  idempotencyKey: string,
  warehouseId?: number | null
): StockCountPayload {
  const parsedCounted = dec(draft.countedQuantity);
  const parsedSystem = dec(systemQuantitySeen) ?? 0n;

  return {
    item_id: draft.itemId ?? 0,
    ...(warehouseId ? { warehouse_id: warehouseId } : {}),
    system_quantity_seen: toApi(parsedSystem, 4),
    counted_quantity: parsedCounted === null ? draft.countedQuantity.trim() : toApi(parsedCounted, 4),
    ...inputSourcePayload(draft.inputSource),
    reason: draft.reason.trim() || null,
    occurred_at: draft.occurredAt,
    idempotency_key: idempotencyKey,
  };
}

export function validateReversalReason(reason: string): string | null {
  const trimmed = reason.trim();
  if (!trimmed) {
    return 'Indicá el motivo de la anulación.';
  }
  if (trimmed.length > 255) {
    return 'El motivo no puede superar los 255 caracteres.';
  }
  return null;
}
