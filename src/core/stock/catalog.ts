import { formatQuantity } from './format';
import {
  ItemBehavior,
  ItemCategory,
  ItemCategoryOption,
  ItemDocumentType,
  ItemPayload,
  StockItem,
} from './types';

export const ITEM_DOCUMENT_TYPE_FILTERS: {
  value: ItemDocumentType | 'ALL';
  label: string;
}[] = [
  { value: 'ALL', label: 'Todas' },
  { value: 'CONSUMPTION', label: 'Consumos' },
  { value: 'COUNT_ADJUSTMENT', label: 'Conteos' },
  { value: 'INITIAL_STOCK', label: 'Stock inicial' },
  { value: 'PURCHASE_RECEIPT', label: 'Compras' },
  { value: 'DELIVERY_RECEIPT', label: 'Remitos' },
  { value: 'VALUATION', label: 'Valorizaciones' },
  { value: 'RETURN_TO_PROVIDER', label: 'Devoluciones' },
  { value: 'REVERSAL', label: 'Reversas' },
];

/**
 * Suggests a presentation name from its packaging, factor and unit symbol ("Frasco × 500 ml"),
 * matching the web frontend's `suggestPresentationName`.
 */
export function suggestPresentationName(
  packaging: string,
  factor: number,
  unitSymbol: string
): string {
  const pkg = packaging.trim();
  const hasValidFactor = Number.isFinite(factor) && factor > 0;
  if (!pkg && !hasValidFactor) return '';
  const formattedFactor = hasValidFactor ? formatQuantity(String(factor), unitSymbol || null) : '';
  if (pkg && formattedFactor) return `${pkg} × ${formattedFactor}`;
  return pkg || formattedFactor;
}

/**
 * Builds a flat hierarchical list of categories with `depth` and full breadcrumb `path`
 * ("Sanidad › Antiparasitarios") for category selectors.
 */
export function buildCategoryOptions(
  categories: ItemCategory[],
  includeInactive = false
): ItemCategoryOption[] {
  const source = includeInactive ? categories : categories.filter((c) => c.isActive);
  const byParent = new Map<number | null, ItemCategory[]>();

  for (const cat of source) {
    const key = cat.parentId ?? null;
    const list = byParent.get(key) ?? [];
    list.push(cat);
    byParent.set(key, list);
  }

  for (const list of byParent.values()) {
    list.sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name));
  }

  const result: ItemCategoryOption[] = [];
  const walk = (parentId: number | null, depth: number, prefix: string) => {
    const children = byParent.get(parentId) ?? [];
    for (const child of children) {
      const path = prefix ? `${prefix} › ${child.name}` : child.name;
      result.push({ ...child, depth, path });
      walk(child.id, depth + 1, path);
    }
  };

  walk(null, 0, '');
  return result;
}

export interface ItemDraftInput {
  name: string;
  behavior: ItemBehavior;
  unitOfMeasureId: number | null;
  itemCategoryId: number | null;
  code: string;
  description: string;
}

export function validateItemDraft(draft: ItemDraftInput): {
  valid: boolean;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};
  const trimmedName = draft.name.trim();
  const trimmedCode = draft.code.trim().toUpperCase();

  if (!trimmedName) {
    errors.name = 'Ingresá el nombre del artículo o servicio.';
  } else if (trimmedName.length > 150) {
    errors.name = 'El nombre no puede superar los 150 caracteres.';
  }

  if (!draft.unitOfMeasureId || draft.unitOfMeasureId <= 0) {
    errors.unit_of_measure_id = 'Elegí la unidad de medida base.';
  }

  if (trimmedCode && !/^[A-Z0-9_-]{1,32}$/.test(trimmedCode)) {
    errors.code = 'El código sólo admite letras, números, guion y guion bajo (máx. 32).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function buildItemPayload(draft: ItemDraftInput): ItemPayload {
  const trimmedCode = draft.code.trim().toUpperCase();
  const trimmedDesc = draft.description.trim();
  return {
    name: draft.name.trim(),
    behavior: draft.behavior,
    unit_of_measure_id: draft.unitOfMeasureId ?? 0,
    item_category_id: draft.itemCategoryId || null,
    code: trimmedCode || null,
    description: trimmedDesc || null,
  };
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function filterCatalogItems(
  items: StockItem[],
  query: string,
  behavior: ItemBehavior | 'ALL' = 'ALL',
  categoryId: number | null = null,
  includeInactive = false
): StockItem[] {
  const q = normalize(query);
  return items.filter((item) => {
    if (!includeInactive && !item.isActive) return false;
    if (behavior !== 'ALL' && item.behavior !== behavior) return false;
    if (categoryId !== null && item.category?.id !== categoryId) return false;
    if (!q) return true;
    return (
      normalize(item.name).includes(q) ||
      normalize(item.code).includes(q) ||
      Boolean(item.category && normalize(item.category.path).includes(q))
    );
  });
}
