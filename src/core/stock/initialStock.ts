import { convertPreview, InputOption, inputSourcePayload } from './conversion';
import { type Dec, dec, isPositive, mul, round, toApi } from './decimal';
import { InitialStockLine, InitialStockPayload, StockItem } from './types';

let initialLineSeq = 0;
export const nextInitialStockLineKey = (): string => `init-line-${++initialLineSeq}`;

export const emptyInitialStockLine = (
  key: string = nextInitialStockLineKey()
): InitialStockLine => ({
  key,
  itemId: null,
  inputQuantity: '',
  inputSource: '',
  unitPrice: '',
});

export const isBlankInitialStock = (line: InitialStockLine): boolean =>
  !line.itemId && !line.inputQuantity.trim() && !line.unitPrice.trim();

export const withTrailingInitialStock = (lines: InitialStockLine[]): InitialStockLine[] =>
  lines.length === 0 || !isBlankInitialStock(lines[lines.length - 1])
    ? [...lines, emptyInitialStockLine()]
    : lines;

export interface InitialStockLinePreview {
  convertedQuantity: Dec | null;
  unitSymbol: string | null;
  lineAmount: Dec | null;
}

/**
 * Computes the converted quantity in the item's unit and the line total (`inputQuantity * unitPrice`)
 * for an Initial Stock row (DS4).
 */
export function previewInitialStockLine(
  line: InitialStockLine,
  item: StockItem | undefined,
  options: InputOption[]
): InitialStockLinePreview {
  const unitSymbol = item?.unit?.symbol ?? null;
  const option = options.find((o) => o.value === line.inputSource);
  const convertedQuantity = convertPreview(line.inputQuantity, option);
  const parsedInputQty = dec(line.inputQuantity);
  const parsedPrice = dec(line.unitPrice);

  const lineAmount =
    parsedInputQty !== null && parsedPrice !== null && parsedInputQty > 0n && parsedPrice >= 0n
      ? round(mul(parsedInputQty, parsedPrice), 2)
      : null;

  return {
    convertedQuantity,
    unitSymbol,
    lineAmount,
  };
}

export interface InitialStockValidationResult {
  valid: boolean;
  headerErrors: Record<string, string>;
  cellErrors: Record<string, Record<string, string>>;
  domainError: string | null;
}

/**
 * Validates the Initial Stock draft locally before sending `POST /item-documents/initial-stock`.
 * Cost per unit accepts `0` when the historical cost is unknown.
 */
export function validateInitialStockDraft(
  occurredAt: string,
  lines: InitialStockLine[],
  todayIso: string = new Date().toISOString().slice(0, 10)
): InitialStockValidationResult {
  const headerErrors: Record<string, string> = {};
  const cellErrors: Record<string, Record<string, string>> = {};
  let domainError: string | null = null;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(occurredAt)) {
    headerErrors.occurred_at = 'Ingresá una fecha válida (AAAA-MM-DD).';
  } else if (occurredAt.slice(0, 10) > todayIso) {
    headerErrors.occurred_at = 'La fecha no puede ser futura.';
  }

  const filled = lines.filter((l) => !isBlankInitialStock(l));
  if (filled.length === 0) {
    domainError = 'El stock inicial debe tener al menos un artículo.';
  }

  const seenItems = new Set<number>();
  for (const line of filled) {
    const lineErr: Record<string, string> = {};
    if (!line.itemId) {
      lineErr.item_id = 'Elegí un artículo.';
    } else if (seenItems.has(line.itemId)) {
      lineErr.item_id = 'El artículo está repetido: sumá las cantidades en un solo renglón.';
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

    const parsedPrice = dec(line.unitPrice);
    if (!line.unitPrice.trim() || parsedPrice === null || parsedPrice < 0n) {
      lineErr.input_unit_price = 'Ingresá el costo unitario (0 si no se conoce).';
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

export function buildInitialStockPayload(
  lines: InitialStockLine[],
  occurredAt: string,
  notes: string,
  idempotencyKey: string
): { payload: InitialStockPayload; lineKeys: string[] } {
  const sent = lines.filter((l) => !isBlankInitialStock(l));
  const formatDec = (value: string, scale: number): string => {
    const parsed = dec(value);
    return parsed === null ? value.trim() : toApi(parsed, scale);
  };

  return {
    lineKeys: sent.map((l) => l.key),
    payload: {
      occurred_at: occurredAt,
      notes: notes.trim() || null,
      idempotency_key: idempotencyKey,
      lines: sent.map((l) => ({
        item_id: l.itemId ?? 0,
        input_quantity: formatDec(l.inputQuantity, 4),
        ...inputSourcePayload(l.inputSource),
        input_unit_price: formatDec(l.unitPrice, 6),
      })),
    },
  };
}
