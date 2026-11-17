import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { OwnBatch } from '../../core/batches/types';
import { Provider } from '../../core/providers/types';
import { filterCatalogItems } from '../../core/stock/catalog';
import { calculateStockKpis } from '../../core/stock/consumption';
import { add, dec, ZERO } from '../../core/stock/decimal';
import {
  ItemDocument,
  StockIncident,
  StockItem,
  StockItemDetail,
  UnitOfMeasure,
} from '../../core/stock/types';
import { BatchApi } from '../../infrastructure/api/BatchApi';
import { ProviderApi } from '../../infrastructure/api/ProviderApi';
import { StockApi } from '../../infrastructure/api/StockApi';
import { AppHeader } from '../components/AppHeader';
import { InitialStockModal } from '../components/stock/InitialStockModal';
import { ItemDocumentDetailModal } from '../components/stock/ItemDocumentDetailModal';
import { ItemFormModal } from '../components/stock/ItemFormModal';
import { RegisterConsumptionModal } from '../components/stock/RegisterConsumptionModal';
import { RegisterStockCountModal } from '../components/stock/RegisterStockCountModal';
import { StockItemCard } from '../components/stock/StockItemCard';
import { StockItemDetailModal } from '../components/stock/StockItemDetailModal';
import { StockOperationsAndIncidentsView } from '../components/stock/StockOperationsAndIncidentsView';
import { StockProvidersList } from '../components/stock/StockProvidersList';
import {
  CatalogBehaviorFilter,
  StockSectionTab,
  StockTopPanel,
} from '../components/stock/StockTopPanel';
import { colors, fonts, radius } from '../reader/theme';

export function StockScreen() {
  const [items, setItems] = useState<StockItem[]>([]);
  const [documents, setDocuments] = useState<ItemDocument[]>([]);
  const [incidents, setIncidents] = useState<StockIncident[]>([]);
  const [batches, setBatches] = useState<OwnBatch[]>([]);
  const [units, setUnits] = useState<UnitOfMeasure[]>([]);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [activeTab, setActiveTab] = useState<StockSectionTab>('items');
  const [search, setSearch] = useState('');
  const [behaviorFilter, setBehaviorFilter] = useState<CatalogBehaviorFilter>('STOCKED_ONLY');

  const [detailItem, setDetailItem] = useState<StockItem | null>(null);
  const [editingItem, setEditingItem] = useState<StockItemDetail | null>(null);
  const [itemFormOpen, setItemFormOpen] = useState(false);
  const [consumptionTarget, setConsumptionTarget] = useState<StockItem | null>(null);
  const [consumptionOpen, setConsumptionOpen] = useState(false);
  const [countTarget, setCountTarget] = useState<StockItem | null>(null);
  const [countOpen, setCountOpen] = useState(false);
  const [initialStockOpen, setInitialStockOpen] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<ItemDocument | null>(null);

  const loadAll = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const [itemsRes, docsRes, incRes, batchesRes, loadedUnits, provRes] = await Promise.all([
        StockApi.listItems({ includeInactive: true }),
        StockApi.listItemDocuments(),
        StockApi.listStockIncidents('OPEN'),
        BatchApi.listOwn(),
        StockApi.listUnits(),
        ProviderApi.list(),
      ]);
      setItems(itemsRes.items);
      setDocuments(docsRes.documents);
      setIncidents(incRes.incidents);
      setBatches(batchesRes.batches);
      setUnits(loadedUnits);
      setProviders(provRes.providers);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const stockedItems = useMemo(
    () => items.filter((item) => item.isActive && item.behavior === 'STOCKED_ARTICLE'),
    [items]
  );
  const totalValuation = useMemo(
    () =>
      stockedItems.reduce(
        (sum, item) => add(sum, dec(item.stock?.value) ?? ZERO),
        ZERO
      ),
    [stockedItems]
  );
  const kpis = useMemo(() => calculateStockKpis(stockedItems), [stockedItems]);

  const visibleItems = useMemo(() => {
    const behavior =
      behaviorFilter === 'STOCKED_ONLY'
        ? 'STOCKED_ARTICLE'
        : behaviorFilter === 'ALL'
          ? 'ALL'
          : behaviorFilter;
    return filterCatalogItems(items, search, behavior, null, true);
  }, [items, search, behaviorFilter]);

  const handleOpenDocumentById = async (documentId: number) => {
    const existing = documents.find((doc) => doc.id === documentId);
    if (existing) {
      setSelectedDocument(existing);
      return;
    }
    try {
      const fetched = await StockApi.getItemDocument(documentId);
      setSelectedDocument(fetched);
    } catch {
      // Ignore if offline and not cached
    }
  };

  return (
    <View style={styles.screen}>
      <AppHeader title="Stock e Insumos" subtitle="Depósito, Kardex y Catálogo B1/B2/C" />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => loadAll(true)} />
        }
      >
        <StockTopPanel
          totalValuation={totalValuation}
          stockedCount={kpis.totalArticles}
          alertCount={kpis.alertsCount}
          activeTab={activeTab}
          onChangeTab={setActiveTab}
          search={search}
          onChangeSearch={setSearch}
          behaviorFilter={behaviorFilter}
          onChangeBehaviorFilter={setBehaviorFilter}
          onOpenConsumption={() => {
            setConsumptionTarget(null);
            setConsumptionOpen(true);
          }}
          onOpenCount={() => {
            setCountTarget(null);
            setCountOpen(true);
          }}
          onOpenInitialStock={() => setInitialStockOpen(true)}
          onOpenCreateItem={() => {
            setEditingItem(null);
            setItemFormOpen(true);
          }}
        />

        {loading ? (
          <View style={styles.loaderBox}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loaderText}>Cargando inventario y catálogo…</Text>
          </View>
        ) : activeTab === 'items' ? (
          visibleItems.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>No se encontraron ítems para este filtro.</Text>
            </View>
          ) : (
            visibleItems.map((item) => (
              <StockItemCard
                key={item.id}
                item={item}
                onPress={() => setDetailItem(item)}
                onConsume={() => {
                  setConsumptionTarget(item);
                  setConsumptionOpen(true);
                }}
                onCount={() => {
                  setCountTarget(item);
                  setCountOpen(true);
                }}
              />
            ))
          )
        ) : activeTab === 'providers' ? (
          <StockProvidersList
            providers={providers}
            onUpdated={() => void loadAll(true)}
          />
        ) : (
          <StockOperationsAndIncidentsView
            mode={activeTab}
            documents={documents}
            incidents={incidents}
            onSelectDocument={setSelectedDocument}
            onIncidentResolved={() => void loadAll(true)}
          />
        )}
      </ScrollView>

      <StockItemDetailModal
        item={detailItem}
        onClose={() => setDetailItem(null)}
        onConsumeItem={(item) => { setConsumptionTarget(item); setConsumptionOpen(true); }}
        onCountItem={(item) => { setCountTarget(item); setCountOpen(true); }}
        onEditItem={(detail) => { setEditingItem(detail); setItemFormOpen(true); }}
        onOpenDocumentId={handleOpenDocumentById}
      />

      <ItemFormModal visible={itemFormOpen} editingItem={editingItem} units={units} onClose={() => setItemFormOpen(false)} onSaved={() => void loadAll(true)} />
      <RegisterConsumptionModal visible={consumptionOpen} items={items} units={units} batches={batches} initialItem={consumptionTarget} onClose={() => setConsumptionOpen(false)} onSuccess={() => void loadAll(true)} />
      <RegisterStockCountModal visible={countOpen} items={items} units={units} initialItem={countTarget} onClose={() => setCountOpen(false)} onSuccess={() => void loadAll(true)} />
      <InitialStockModal visible={initialStockOpen} items={items} units={units} onClose={() => setInitialStockOpen(false)} onSuccess={() => void loadAll(true)} />
      <ItemDocumentDetailModal visible={Boolean(selectedDocument)} document={selectedDocument} onClose={() => setSelectedDocument(null)} onReversed={() => void loadAll(true)} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 14, gap: 10, paddingBottom: 36 },
  loaderBox: { paddingVertical: 40, alignItems: 'center', gap: 8 },
  loaderText: { fontFamily: fonts.medium, fontSize: 13, color: colors.muted },
  emptyCard: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderSubtle, padding: 20, alignItems: 'center' },
  emptyText: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
});
