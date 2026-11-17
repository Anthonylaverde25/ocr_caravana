import { MMKV } from 'react-native-mmkv';
import {
  BatchConsumptionHistory,
  ConsumptionPayload,
  InitialStockPayload,
  ItemCategory,
  ItemDocument,
  ItemDocumentFilters,
  ItemFilters,
  ItemPayload,
  ItemPresentation,
  ItemStockView,
  KardexRow,
  ProviderLinkPayload,
  StockCountPayload,
  StockIncident,
  StockItem,
  StockItemDetail,
  UnitOfMeasure,
} from '../../core/stock/types';
import { AuthStore } from '../storage/AuthStore';
import { api, isNoAnswer, unwrap } from './ApiClient';
import {
  mapBatchHistory,
  mapCategory,
  mapDocument,
  mapIncident,
  mapItem,
  mapItemDetail,
  mapItemStockView,
  mapKardexRow,
  mapPresentation,
  mapUnit,
  readStockApiErrors,
} from './StockMappers';

export { readStockApiErrors };

const storage = new MMKV({ id: 'stock-storage' });

const itemsKey = (companyId: number, scope: string) => `items:${companyId}:${scope}`;
const itemsAtKey = (companyId: number, scope: string) => `items_at:${companyId}:${scope}`;
const itemDetailKey = (companyId: number, itemId: number) => `item_detail:${companyId}:${itemId}`;
const itemStockKey = (companyId: number, itemId: number) => `item_stock:${companyId}:${itemId}`;
const itemKardexKey = (companyId: number, itemId: number) => `item_kardex:${companyId}:${itemId}`;
const unitsKey = (companyId: number) => `units_of_measure:${companyId}`;
const categoriesKey = (companyId: number) => `item_categories:${companyId}`;
const batchHistoryKey = (companyId: number, batchId: number) => `batch_consumption:${companyId}:${batchId}`;
const itemDocumentsKey = (companyId: number, type: string) => `item_documents:${companyId}:${type}`;
const itemDocumentDetailKey = (companyId: number, docId: number) => `item_document:${companyId}:${docId}`;
const stockIncidentsKey = (companyId: number, status: string) => `stock_incidents:${companyId}:${status}`;

async function resolveCompanyId(companyId?: number): Promise<number> {
  return companyId ?? (await AuthStore.get())?.company.id ?? 0;
}

export const StockApi = {
  async listItems(
    filters?: ItemFilters,
    companyId?: number
  ): Promise<{ items: StockItem[]; offlineSince: string | null }> {
    const cid = await resolveCompanyId(companyId);
    const scope = `${filters?.behavior ?? 'ALL'}:${filters?.categoryId ?? 'ALL'}:${filters?.includeInactive ? 1 : 0}`;
    try {
      const { data } = await api.get('/items', {
        params: {
          behavior: filters?.behavior,
          category_id: filters?.categoryId,
          search: filters?.search || undefined,
          include_inactive: filters?.includeInactive ? 1 : undefined,
        },
      });
      const items = unwrap<any>(data).map(mapItem);
      storage.set(itemsKey(cid, scope), JSON.stringify(items));
      storage.set(itemsAtKey(cid, scope), new Date().toISOString());
      return { items, offlineSince: null };
    } catch (err) {
      const cached = isNoAnswer(err) ? storage.getString(itemsKey(cid, scope)) : undefined;
      if (cached) {
        try {
          return {
            items: JSON.parse(cached) as StockItem[],
            offlineSince: storage.getString(itemsAtKey(cid, scope)) ?? null,
          };
        } catch {
          // Fall through
        }
      }
      throw err;
    }
  },

  async listStockedItems(
    companyId?: number
  ): Promise<{ items: StockItem[]; offlineSince: string | null }> {
    return StockApi.listItems({ behavior: 'STOCKED_ARTICLE' }, companyId);
  },

  async getItemDetail(itemId: number, companyId?: number): Promise<StockItemDetail> {
    const cid = await resolveCompanyId(companyId);
    try {
      const { data } = await api.get(`/items/${itemId}`);
      const detail = mapItemDetail(data?.data ?? data);
      storage.set(itemDetailKey(cid, itemId), JSON.stringify(detail));
      return detail;
    } catch (err) {
      const cached = isNoAnswer(err) ? storage.getString(itemDetailKey(cid, itemId)) : undefined;
      if (cached) {
        try {
          return JSON.parse(cached) as StockItemDetail;
        } catch {
          // Fall through
        }
      }
      throw err;
    }
  },

  async createItem(payload: ItemPayload): Promise<StockItemDetail> {
    const { data } = await api.post('/items', payload);
    return mapItemDetail(data?.data ?? data);
  },

  async updateItem(itemId: number, payload: Partial<ItemPayload>): Promise<StockItemDetail> {
    const { data } = await api.patch(`/items/${itemId}`, payload);
    return mapItemDetail(data?.data ?? data);
  },

  async setItemActive(itemId: number, isActive: boolean): Promise<StockItemDetail> {
    const { data } = await api.patch(`/items/${itemId}/active`, { is_active: isActive });
    return mapItemDetail(data?.data ?? data);
  },

  async addPresentation(
    itemId: number,
    name: string,
    factorToItemUnit: number
  ): Promise<ItemPresentation> {
    const { data } = await api.post(`/items/${itemId}/presentations`, {
      name,
      factor_to_item_unit: factorToItemUnit,
    });
    return mapPresentation(data?.data ?? data);
  },

  async updatePresentation(
    itemId: number,
    presentationId: number,
    name: string,
    factorToItemUnit: number
  ): Promise<ItemPresentation> {
    const { data } = await api.patch(`/items/${itemId}/presentations/${presentationId}`, {
      name,
      factor_to_item_unit: factorToItemUnit,
    });
    return mapPresentation(data?.data ?? data);
  },

  async setPresentationActive(
    itemId: number,
    presentationId: number,
    isActive: boolean
  ): Promise<ItemPresentation> {
    const { data } = await api.patch(`/items/${itemId}/presentations/${presentationId}/active`, {
      is_active: isActive,
    });
    return mapPresentation(data?.data ?? data);
  },

  async syncItemProviders(
    itemId: number,
    links: ProviderLinkPayload[]
  ): Promise<StockItemDetail> {
    const { data } = await api.put(`/items/${itemId}/providers`, { providers: links });
    return mapItemDetail(data?.data ?? data);
  },

  async getItemStock(itemId: number, companyId?: number): Promise<ItemStockView> {
    const cid = await resolveCompanyId(companyId);
    try {
      const { data } = await api.get(`/items/${itemId}/stock`);
      const view = mapItemStockView(data?.data ?? data);
      storage.set(itemStockKey(cid, itemId), JSON.stringify(view));
      return view;
    } catch (err) {
      const cached = isNoAnswer(err) ? storage.getString(itemStockKey(cid, itemId)) : undefined;
      if (cached) {
        try {
          return JSON.parse(cached) as ItemStockView;
        } catch {
          // Fall through
        }
      }
      throw err;
    }
  },

  async setCriticalStock(
    itemId: number,
    warehouseId: number,
    criticalStock: string | null
  ): Promise<ItemStockView> {
    const { data } = await api.patch(`/items/${itemId}/stock/${warehouseId}/critical`, {
      critical_stock: criticalStock,
    });
    return mapItemStockView(data?.data ?? data);
  },

  async getItemKardex(
    itemId: number,
    companyId?: number,
    filters?: { from?: string; to?: string; page?: number }
  ): Promise<{ rows: KardexRow[]; total: number; fromCache: boolean }> {
    const cid = await resolveCompanyId(companyId);
    try {
      const { data } = await api.get(`/items/${itemId}/kardex`, {
        params: {
          per_page: 50,
          from: filters?.from || undefined,
          to: filters?.to || undefined,
          page: filters?.page || undefined,
        },
      });
      const rows = unwrap<any>(data).map(mapKardexRow);
      const total = Number(data?.total ?? rows.length);
      storage.set(itemKardexKey(cid, itemId), JSON.stringify({ rows, total }));
      return { rows, total, fromCache: false };
    } catch (err) {
      const cached = isNoAnswer(err) ? storage.getString(itemKardexKey(cid, itemId)) : undefined;
      if (cached) {
        try {
          const parsed = JSON.parse(cached) as { rows: KardexRow[]; total: number };
          return { ...parsed, fromCache: true };
        } catch {
          // Fall through
        }
      }
      throw err;
    }
  },

  async listUnits(companyId?: number): Promise<UnitOfMeasure[]> {
    const cid = await resolveCompanyId(companyId);
    try {
      const { data } = await api.get('/units-of-measure');
      const units = unwrap<any>(data).map(mapUnit);
      storage.set(unitsKey(cid), JSON.stringify(units));
      return units;
    } catch (err) {
      const cached = isNoAnswer(err) ? storage.getString(unitsKey(cid)) : undefined;
      if (cached) {
        try {
          return JSON.parse(cached) as UnitOfMeasure[];
        } catch {
          // Fall through
        }
      }
      throw err;
    }
  },

  async listCategories(
    includeInactive = false,
    companyId?: number
  ): Promise<ItemCategory[]> {
    const cid = await resolveCompanyId(companyId);
    try {
      const { data } = await api.get('/item-categories', {
        params: includeInactive ? { include_inactive: 1 } : undefined,
      });
      const categories = unwrap<any>(data).map(mapCategory);
      storage.set(categoriesKey(cid), JSON.stringify(categories));
      return categories;
    } catch (err) {
      const cached = isNoAnswer(err) ? storage.getString(categoriesKey(cid)) : undefined;
      if (cached) {
        try {
          return JSON.parse(cached) as ItemCategory[];
        } catch {
          // Fall through
        }
      }
      throw err;
    }
  },

  async registerInitialStock(payload: InitialStockPayload): Promise<ItemDocument> {
    const { data } = await api.post('/item-documents/initial-stock', payload);
    return mapDocument(data?.data ?? data);
  },

  async registerConsumption(payload: ConsumptionPayload): Promise<ItemDocument> {
    const { data } = await api.post('/item-documents/consumptions', payload);
    return mapDocument(data?.data ?? data);
  },

  async registerStockCount(payload: StockCountPayload): Promise<ItemDocument> {
    const { data } = await api.post('/item-documents/counts', payload);
    return mapDocument(data?.data ?? data);
  },

  async listItemDocuments(
    companyId?: number,
    filters?: ItemDocumentFilters
  ): Promise<{ documents: ItemDocument[]; fromCache: boolean }> {
    const cid = await resolveCompanyId(companyId);
    const typeFilter = filters?.type && filters.type !== 'ALL' ? filters.type : 'ALL';
    try {
      const { data } = await api.get('/item-documents', {
        params: {
          per_page: 50,
          type: typeFilter === 'ALL' ? undefined : typeFilter,
          from: filters?.from || undefined,
          to: filters?.to || undefined,
        },
      });
      const documents = unwrap<any>(data).map(mapDocument);
      storage.set(itemDocumentsKey(cid, typeFilter), JSON.stringify(documents));
      return { documents, fromCache: false };
    } catch (err) {
      const cached = isNoAnswer(err)
        ? storage.getString(itemDocumentsKey(cid, typeFilter))
        : undefined;
      if (cached) {
        try {
          return { documents: JSON.parse(cached) as ItemDocument[], fromCache: true };
        } catch {
          // Fall through
        }
      }
      throw err;
    }
  },

  async getItemDocument(docId: number, companyId?: number): Promise<ItemDocument> {
    const cid = await resolveCompanyId(companyId);
    try {
      const { data } = await api.get(`/item-documents/${docId}`);
      const doc = mapDocument(data?.data ?? data);
      storage.set(itemDocumentDetailKey(cid, docId), JSON.stringify(doc));
      return doc;
    } catch (err) {
      const cached = isNoAnswer(err) ? storage.getString(itemDocumentDetailKey(cid, docId)) : undefined;
      if (cached) {
        try {
          return JSON.parse(cached) as ItemDocument;
        } catch {
          // Fall through
        }
      }
      throw err;
    }
  },

  async reverseItemDocument(
    docId: number,
    reason: string,
    idempotencyKey: string
  ): Promise<ItemDocument> {
    const { data } = await api.post(`/item-documents/${docId}/reversal`, {
      reason,
      idempotency_key: idempotencyKey,
    });
    return mapDocument(data?.data ?? data);
  },

  async listStockIncidents(
    status: 'OPEN' | 'RESOLVED' = 'OPEN',
    companyId?: number
  ): Promise<{ incidents: StockIncident[]; fromCache: boolean }> {
    const cid = await resolveCompanyId(companyId);
    try {
      const { data } = await api.get('/stock-incidents', { params: { status } });
      const incidents = unwrap<any>(data).map(mapIncident);
      storage.set(stockIncidentsKey(cid, status), JSON.stringify(incidents));
      return { incidents, fromCache: false };
    } catch (err) {
      const cached = isNoAnswer(err) ? storage.getString(stockIncidentsKey(cid, status)) : undefined;
      if (cached) {
        try {
          return { incidents: JSON.parse(cached) as StockIncident[], fromCache: true };
        } catch {
          // Fall through
        }
      }
      throw err;
    }
  },

  async resolveStockIncident(incidentId: number, resolution: string): Promise<StockIncident> {
    const { data } = await api.patch(`/stock-incidents/${incidentId}/resolve`, {
      resolution,
    });
    return mapIncident(data?.data ?? data);
  },

  async getBatchConsumptionHistory(
    batchId: number,
    companyId?: number
  ): Promise<{ history: BatchConsumptionHistory; fromCache: boolean }> {
    const cid = await resolveCompanyId(companyId);
    try {
      const { data } = await api.get(`/batches/${batchId}/consumption-history`);
      const history = mapBatchHistory(data?.data ?? data);
      storage.set(batchHistoryKey(cid, batchId), JSON.stringify(history));
      return { history, fromCache: false };
    } catch (err) {
      const cached = isNoAnswer(err) ? storage.getString(batchHistoryKey(cid, batchId)) : undefined;
      if (cached) {
        try {
          return { history: JSON.parse(cached) as BatchConsumptionHistory, fromCache: true };
        } catch {
          // Fall through
        }
      }
      throw err;
    }
  },
};
