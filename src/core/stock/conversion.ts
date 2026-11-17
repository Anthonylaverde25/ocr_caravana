import { type Dec, dec, div, isPositive, mul, round, sub, ZERO } from './decimal';
import { ItemPresentation, StockItem, UnitOfMeasure } from './types';

/** One choice of the "Unidad o presentación" selector, with how many item units one of it holds. */
export interface InputOption {
  /** "u:12" (a unit) or "p:5" (a presentation of the item). */
  value: string;
  label: string;
  kind: 'unit' | 'presentation';
  id: number;
  factor: Dec;
}

const toDec = (value: number | string): Dec => dec(String(value)) ?? 0n;
const min = (a: Dec, b: Dec): Dec => (a < b ? a : b);

/**
 * What the consumption line may be entered in (D16, I17): the item's own unit first, then its active
 * presentations, then the active units that convert to it (same dimension, both with a factor).
 */
export function inputOptions(
  itemUnitId: number | null | undefined,
  units: UnitOfMeasure[],
  presentations: ItemPresentation[]
): InputOption[] {
  const itemUnit = units.find((u) => u.id === itemUnitId);
  if (!itemUnit) return [];

  const options: InputOption[] = [
    {
      value: `u:${itemUnit.id}`,
      label: `${itemUnit.name} (${itemUnit.symbol})`,
      kind: 'unit',
      id: itemUnit.id,
      factor: toDec(1),
    },
  ];

  presentations
    .filter((p) => p.isActive)
    .forEach((p) =>
      options.push({
        value: `p:${p.id}`,
        label: p.name,
        kind: 'presentation',
        id: p.id,
        factor: toDec(p.factorToItemUnit),
      })
    );

  if (itemUnit.factorToBase !== null) {
    units
      .filter((u) => u.id !== itemUnit.id && u.isActive && u.dimension === itemUnit.dimension && u.factorToBase !== null)
      .forEach((u) => {
        const factor = div(toDec(u.factorToBase as number), toDec(itemUnit.factorToBase as number));
        if (factor !== null) {
          options.push({
            value: `u:${u.id}`,
            label: `${u.name} (${u.symbol})`,
            kind: 'unit',
            id: u.id,
            factor,
          });
        }
      });
  }

  return options;
}

/** The quantity in the item's unit, as the backend will convert it (4 decimals). */
export function convertPreview(quantity: string, option: InputOption | undefined): Dec | null {
  const parsed = dec(quantity);
  return parsed === null || !option ? null : round(mul(parsed, option.factor), 4);
}

/** "u:12" -> { input_unit_id: 12 }, "p:5" -> { input_presentation_id: 5 }. */
export function inputSourcePayload(value: string): {
  input_unit_id: number | null;
  input_presentation_id: number | null;
} {
  const [kind, id] = value.split(':');
  return kind === 'p'
    ? { input_unit_id: null, input_presentation_id: Number(id) || null }
    : { input_unit_id: Number(id) || null, input_presentation_id: null };
}

/** Units with a cost: the balance minus what waits for its invoice (delivery C). */
export function valuedOf(item: StockItem | undefined): Dec | null {
  const quantity = dec(item?.stock?.quantity);
  return quantity === null ? null : sub(quantity, dec(item?.stock?.unvaluedQuantity) ?? ZERO);
}

/** The current average cost of an item over its valued units; null without valued stock. */
export function averageOf(item: StockItem | undefined): Dec | null {
  const valued = valuedOf(item);
  const value = dec(item?.stock?.value);
  return valued !== null && value !== null && isPositive(valued) ? div(value, valued) : null;
}

/**
 * What of a consumption has a known cost (model 2.4): the valued units first, then the units of
 * unpriced delivery notes, whose cost comes with the invoice.
 */
export function splitConsumptionValuation(
  quantity: Dec,
  item: StockItem | undefined
): { known: Dec; pending: Dec } {
  const valued = valuedOf(item) ?? ZERO;
  const unvalued = dec(item?.stock?.unvaluedQuantity) ?? ZERO;
  const fromValued = min(quantity, valued > ZERO ? valued : ZERO);
  const pending = min(sub(quantity, fromValued), unvalued);
  return { known: sub(quantity, pending), pending };
}

export interface LineCostPreview {
  quantity: Dec | null;
  unitSymbol: string | null;
  estimate: Dec | null;
  pendingUnits: Dec | null;
  warning: string | undefined;
}

/**
 * Computes the converted quantity, estimated cost at the warehouse's current average, and any
 * non-blocking warning (unvalued delivery note units or negative balance).
 */
export function previewConsumptionLine(
  inputQuantity: string,
  inputSource: string,
  item: StockItem | undefined,
  options: InputOption[]
): LineCostPreview {
  const unitSymbol = item?.unit?.symbol ?? null;
  const option = options.find((o) => o.value === inputSource);
  const quantity = convertPreview(inputQuantity, option);
  const average = averageOf(item);
  const parts = quantity !== null ? splitConsumptionValuation(quantity, item) : null;
  const estimate = parts !== null && average !== null ? round(mul(parts.known, average), 2) : null;
  const pendingUnits = parts !== null && isPositive(parts.pending) ? parts.pending : null;

  const balance = dec(item?.stock?.quantity) ?? ZERO;
  const willGoNegative = quantity !== null && isPositive(quantity) && sub(balance, quantity) < ZERO;

  let warning: string | undefined;
  if (pendingUnits !== null) {
    warning = 'Parte sale de un remito sin precio: su costo queda pendiente hasta que llegue la factura.';
  } else if (item && (average === null || willGoNegative) && inputQuantity.trim() !== '') {
    warning = 'Sin saldo suficiente: quedará en negativo y se abrirá una novedad.';
  }

  return {
    quantity,
    unitSymbol,
    estimate,
    pendingUnits,
    warning,
  };
}
