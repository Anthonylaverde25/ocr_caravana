import { dec, isPositive, toApi } from './decimal';
import { inputSourcePayload } from './conversion';
import {
  ConsumptionHeader,
  ConsumptionLine,
  ConsumptionPayload,
  ItemBehavior,
  StockItem,
} from './types';

let counter = 0;
export const nextConsumptionLineKey = (): string => `cline-${++counter}`;

export const emptyConsumptionLine = (key: string = nextConsumptionLineKey()): ConsumptionLine => ({
  key,
  itemId: null,
  inputQuantity: '',
  inputSource: '',
});

export const isBlankConsumption = (line: ConsumptionLine): boolean =>
  !line.itemId && !line.inputQuantity.trim();

/** Ensures there is always one empty row at the end to keep adding articles. */
export const withTrailingConsumption = (lines: ConsumptionLine[]): ConsumptionLine[] =>
  lines.length === 0 || !isBlankConsumption(lines[lines.length - 1])
    ? [...lines, emptyConsumptionLine()]
    : lines;

export interface ConsumptionValidationResult {
  valid: boolean;
  headerErrors: Record<string, string>;
  cellErrors: Record<string, Record<string, string>>;
  domainError: string | null;
}

/**
 * Validates the consumption form locally before sending it to the server (matching RegisterConsumptionUseCase).
 */
export function validateConsumptionDraft(
  header: ConsumptionHeader,
  lines: ConsumptionLine[],
  todayIso: string = new Date().toISOString().slice(0, 10)
): ConsumptionValidationResult {
  const headerErrors: Record<string, string> = {};
  const cellErrors: Record<string, Record<string, string>> = {};
  let domainError: string | null = null;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(header.occurredAt)) {
    headerErrors.occurred_at = 'Ingresá una fecha válida (AAAA-MM-DD).';
  } else if (header.occurredAt.slice(0, 10) > todayIso) {
    headerErrors.occurred_at = 'La fecha no puede ser futura.';
  }

  if (header.batchId !== null) {
    const heads = Number(header.heads);
    if (!header.heads.trim() || !Number.isInteger(heads) || heads < 1) {
      headerErrors.heads_treated = 'Indicá cuántas cabezas recibieron el consumo (mínimo 1).';
    }
  }

  const filled = lines.filter((l) => !isBlankConsumption(l));
  if (filled.length === 0) {
    domainError = 'El consumo debe tener al menos un artículo.';
  }

  const seenItems = new Set<number>();
  for (const line of filled) {
    const lineErr: Record<string, string> = {};
    if (!line.itemId) {
      lineErr.item_id = 'Elegí un artículo.';
    } else if (seenItems.has(line.itemId)) {
      lineErr.item_id = 'El artículo está dos veces: sumá las cantidades en un renglón.';
    } else {
      seenItems.add(line.itemId);
    }

    const parsedQty = dec(line.inputQuantity);
    if (parsedQty === null || !isPositive(parsedQty)) {
      lineErr.input_quantity = 'Ingresá una cantidad mayor a 0.';
    }

    if (!line.inputSource) {
      lineErr.input_unit_id = 'Elegí la unidad o presentación.';
    }

    if (Object.keys(lineErr).length > 0) {
      cellErrors[line.key] = lineErr;
    }
  }

  const valid =
    Object.keys(headerErrors).length === 0 &&
    Object.keys(cellErrors).length === 0 &&
    domainError === null;

  return { valid, headerErrors, cellErrors, domainError };
}

export function buildConsumptionPayload(
  header: ConsumptionHeader,
  lines: ConsumptionLine[],
  idempotencyKey: string
): { payload: ConsumptionPayload; lineKeys: string[] } {
  const sent = lines.filter((l) => !isBlankConsumption(l));
  const quantity = (value: string): string => {
    const parsed = dec(value);
    return parsed === null ? value.trim() : toApi(parsed, 4);
  };

  return {
    lineKeys: sent.map((l) => l.key),
    payload: {
      occurred_at: header.occurredAt,
      batch_id: header.batchId,
      heads_treated: header.batchId && header.heads ? Number(header.heads) : null,
      notes: header.notes.trim() || null,
      idempotency_key: idempotencyKey,
      lines: sent.map((l) => ({
        item_id: l.itemId ?? 0,
        input_quantity: quantity(l.inputQuantity),
        ...inputSourcePayload(l.inputSource),
      })),
    },
  };
}

export function behaviorLabel(behavior: ItemBehavior): string {
  switch (behavior) {
    case 'STOCKED_ARTICLE':
      return 'Artículo de stock';
    case 'EXPENSE_ARTICLE':
      return 'Gasto directo';
    case 'SERVICE':
      return 'Servicio';
  }
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export type StockFilterKind = 'ALL' | 'ALERTS' | 'LOW_ZERO';

export function filterStockItems(
  items: StockItem[],
  query: string,
  filter: StockFilterKind = 'ALL'
): StockItem[] {
  const q = normalize(query);

  return items.filter((item) => {
    if (!item.isActive) return false;

    const hasAlert = Boolean(item.stock?.hasNegative || item.stock?.hasCritical);
    const qty = dec(item.stock?.quantity);
    const isZeroOrNeg = qty === null || qty <= 0n;

    if (filter === 'ALERTS' && !hasAlert) return false;
    if (filter === 'LOW_ZERO' && !isZeroOrNeg && !hasAlert) return false;

    if (!q) return true;

    const byName = normalize(item.name).includes(q);
    const byCode = normalize(item.code).includes(q);
    const byCat = Boolean(item.category && normalize(item.category.path).includes(q));
    return byName || byCode || byCat;
  });
}

export interface StockKpiSummary {
  totalArticles: number;
  withStockCount: number;
  alertsCount: number;
}

export function calculateStockKpis(items: StockItem[]): StockKpiSummary {
  let totalArticles = 0;
  let withStockCount = 0;
  let alertsCount = 0;

  for (const item of items) {
    if (!item.isActive) continue;
    totalArticles += 1;
    const qty = dec(item.stock?.quantity);
    if (qty !== null && isPositive(qty)) {
      withStockCount += 1;
    }
    if (item.stock?.hasNegative || item.stock?.hasCritical) {
      alertsCount += 1;
    }
  }

  return { totalArticles, withStockCount, alertsCount };
}
