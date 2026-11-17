import { OwnBatch, OwnBatchStatusFilter, OwnBatchesKpiSummary } from './types';

/**
 * Normalizes text for case and diacritic insensitive matching.
 */
function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/**
 * Filters a list of own batches based on a search query and a status filter.
 */
export function filterOwnBatches(
  batches: OwnBatch[],
  query: string,
  filter: OwnBatchStatusFilter
): OwnBatch[] {
  const normalizedQuery = normalizeText(query);

  return batches.filter((batch) => {
    // Status filter
    if (filter === 'ACTIVE' && !batch.is_active) {
      return false;
    }
    if (filter === 'INACTIVE' && batch.is_active) {
      return false;
    }
    if (filter === 'IN_SERVICE' && !(batch.is_in_service || batch.active_service_order)) {
      return false;
    }

    // Search query filter
    if (normalizedQuery.length === 0) {
      return true;
    }

    const nameMatch = normalizeText(batch.name).includes(normalizedQuery);
    const activityMatch = Boolean(batch.activity_name && normalizeText(batch.activity_name).includes(normalizedQuery));
    const farmMatch = Boolean(batch.farm_name && normalizeText(batch.farm_name).includes(normalizedQuery));
    const typeMatch = Boolean(batch.batch_type_name && normalizeText(batch.batch_type_name).includes(normalizedQuery));
    const renspaMatch = Boolean(batch.renspa && normalizeText(batch.renspa).includes(normalizedQuery));

    return nameMatch || activityMatch || farmMatch || typeMatch || renspaMatch;
  });
}

/**
 * Batches that never receive a consumption: the animals are dead or slaughtered (DS10).
 */
export const EXCLUDED_CONSUMPTION_BATCH_TYPES = ['INTERNAL_DEATH', 'INTERNAL_CONSUMPTION'];

/**
 * Total heads in the batch as the stock views count them: caravans plus head pending identification.
 */
export function effectiveBatchHeads(batch: Pick<OwnBatch, 'head_count' | 'caravans_count'>): number {
  return batch.head_count ?? batch.caravans_count ?? 0;
}

/**
 * Whether an own batch can receive a stock consumption (DS10).
 */
export function isConsumableBatch(batch: Pick<OwnBatch, 'is_active' | 'batch_type_code'>): boolean {
  if (!batch.is_active) return false;
  return !EXCLUDED_CONSUMPTION_BATCH_TYPES.includes(batch.batch_type_code ?? '');
}

/**
 * Computes aggregate summary metrics for a list of own batches.
 */
export function calculateOwnBatchesKpis(batches: OwnBatch[]): OwnBatchesKpiSummary {
  let totalHeads = 0;
  let inServiceCount = 0;
  let activeBatches = 0;

  for (const batch of batches) {
    totalHeads += effectiveBatchHeads(batch);
    if (batch.is_active) {
      activeBatches += 1;
    }
    if (batch.is_in_service || batch.active_service_order) {
      inServiceCount += 1;
    }
  }

  return {
    totalBatches: batches.length,
    totalHeads,
    inServiceCount,
    activeBatches,
  };
}
