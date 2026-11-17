import { KpiCategoryData, KpiOrderItem, OperationalKpis } from '../../../infrastructure/api/OperationalKpiApi';

export type PendingDocTypeFilter =
  | 'ALL'
  | 'entry_orders'
  | 'birth_orders'
  | 'transfer_orders'
  | 'weaning_orders';

export interface PendingDocumentItem extends KpiOrderItem {
  categoryKey: string;
  categoryTitle: string;
  templateCode: string;
  categoryColor: string;
}

export function flattenOperationalDocs(kpis: OperationalKpis | null): PendingDocumentItem[] {
  if (!kpis) return [];
  const categories: KpiCategoryData[] = [
    kpis.categories.entry_orders,
    kpis.categories.birth_orders,
    kpis.categories.transfer_orders,
    kpis.categories.weaning_orders,
  ].filter(Boolean);

  const result: PendingDocumentItem[] = [];
  for (const cat of categories) {
    if (!cat.items || !Array.isArray(cat.items)) continue;
    for (const item of cat.items) {
      result.push({
        ...item,
        categoryKey: cat.key,
        categoryTitle: cat.title,
        templateCode: cat.template_code,
        categoryColor: cat.color,
      });
    }
  }
  return result;
}

export function buildPendingDocFilterOptions(
  kpis: OperationalKpis | null,
  totalItemsCount: number
): { value: PendingDocTypeFilter; label: string }[] {
  const entryCount = kpis?.categories?.entry_orders?.total_pending ?? 0;
  const birthCount = kpis?.categories?.birth_orders?.total_pending ?? 0;
  const transferCount = kpis?.categories?.transfer_orders?.total_pending ?? 0;
  const weaningCount = kpis?.categories?.weaning_orders?.total_pending ?? 0;

  return [
    { value: 'ALL', label: `Todos (${totalItemsCount})` },
    { value: 'entry_orders', label: `Ingresos (${entryCount})` },
    { value: 'birth_orders', label: `Partos (${birthCount})` },
    { value: 'transfer_orders', label: `Movimientos (${transferCount})` },
    { value: 'weaning_orders', label: `Destetes (${weaningCount})` },
  ];
}

export function matchesPendingDocFilter(
  item: PendingDocumentItem,
  searchQuery: string,
  filter: PendingDocTypeFilter
): boolean {
  if (filter !== 'ALL' && item.categoryKey !== filter) {
    return false;
  }

  const query = searchQuery.trim().toLowerCase();
  if (!query) return true;

  const haystack = [
    item.code,
    item.templateCode,
    item.status_label,
    item.provider_name ?? '',
    item.batch_name ?? '',
    item.source_batch_name ?? '',
    item.weaning_type ?? '',
  ]
    .join(' ')
    .toLowerCase();

  return haystack.includes(query);
}
