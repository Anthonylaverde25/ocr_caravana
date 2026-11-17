import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { CheckCircle, CloudOff, FileText, Clock } from 'lucide-react-native';
import { AppHeader } from '../components/AppHeader';
import { colors, fonts, radius } from '../reader/theme';
import {
  OperationalKpiApi,
  OperationalKpis,
} from '../../infrastructure/api/OperationalKpiApi';
import {
  PendingDocTypeFilter,
  PendingDocumentItem,
  buildPendingDocFilterOptions,
  flattenOperationalDocs,
  matchesPendingDocFilter,
} from '../components/pending-docs/pendingDocsItems';
import { PendingDocsSearchHeader } from '../components/pending-docs/PendingDocsSearchHeader';
import { PendingDocumentCard } from '../components/pending-docs/PendingDocumentCard';

export function PendingDocumentsScreen() {
  const navigation = useNavigation<any>();

  const [kpis, setKpis] = useState<OperationalKpis | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isFromCache, setIsFromCache] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<PendingDocTypeFilter>('ALL');

  const loadKpis = useCallback(async () => {
    try {
      setErrorMsg(null);
      const res = await OperationalKpiApi.getOperationalKpis();
      setKpis(res.data);
      setIsFromCache(res.fromCache);
    } catch {
      setErrorMsg('No se pudo sincronizar con el sistema. Deslizá para reintentar.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadKpis();
    }, [loadKpis])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void loadKpis();
  }, [loadKpis]);

  const allDocs = useMemo(() => flattenOperationalDocs(kpis), [kpis]);

  const filterOptions = useMemo(
    () => buildPendingDocFilterOptions(kpis, allDocs.length),
    [kpis, allDocs.length]
  );

  const filteredDocs = useMemo(
    () => allDocs.filter((doc) => matchesPendingDocFilter(doc, searchQuery, filter)),
    [allDocs, searchQuery, filter]
  );

  const filteredHeadsCount = useMemo(
    () => filteredDocs.reduce((acc, doc) => acc + (doc.planned_heads || 0), 0),
    [filteredDocs]
  );

  const metrics = [
    { label: 'Filtrados', value: filteredDocs.length },
    { label: 'Cabezas planif.', value: filteredHeadsCount },
    { label: 'Total pendientes', value: allDocs.length },
  ];

  const handleDocAction = (item: PendingDocumentItem) => {
    switch (item.categoryKey) {
      case 'entry_orders':
        navigation.navigate('DteScreen');
        break;
      case 'birth_orders':
        navigation.navigate('MainTabs', { screen: 'Planillas' });
        break;
      case 'transfer_orders':
        navigation.navigate('MainTabs', {
          screen: 'Lector',
          params: { batch_name: item.batch_name },
        });
        break;
      case 'weaning_orders':
        navigation.navigate('OperationsScreen');
        break;
      default:
        break;
    }
  };

  const formatLastUpdated = (isoString?: string) => {
    if (!isoString) return '';
    try {
      const date = new Date(isoString);
      const hours = date.getHours().toString().padStart(2, '0');
      const minutes = date.getMinutes().toString().padStart(2, '0');
      return `${hours}:${minutes}`;
    } catch {
      return '';
    }
  };

  return (
    <View style={styles.screenWrapper}>
      <AppHeader
        title="Documentos"
        subtitle="Órdenes y registros del ciclo productivo"
        extended
        onBack={() => navigation.goBack()}
      />

      <PendingDocsSearchHeader
        metrics={metrics}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        filter={filter}
        onFilterChange={setFilter}
        filterOptions={filterOptions}
      />

      {isFromCache && (
        <View style={styles.offlineBanner}>
          <CloudOff size={15} color={colors.warningText} />
          <Text style={styles.offlineText}>
            Sin conexión: mostrando datos guardados localmente{' '}
            {kpis?.summary?.last_updated_at ? `(${formatLastUpdated(kpis.summary.last_updated_at)})` : ''}. Deslizá para reintentar.
          </Text>
        </View>
      )}

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary]}
            tintColor={colors.onPrimary}
          />
        }
      >
        {loading && !kpis ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>Cargando documentos y órdenes operativas…</Text>
          </View>
        ) : errorMsg && !kpis ? (
          <View style={styles.centered}>
            <CloudOff size={40} color={colors.danger} />
            <Text style={styles.emptyTitle}>Error de conexión</Text>
            <Text style={styles.emptySubtitle}>{errorMsg}</Text>
          </View>
        ) : allDocs.length === 0 ? (
          <View style={styles.centered}>
            <View style={styles.emptyCircle}>
              <CheckCircle size={44} color={colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>Todo al día</Text>
            <Text style={styles.emptySubtitle}>
              No hay órdenes operativas ni documentos pendientes de conciliar o registrar en la manga.
            </Text>
          </View>
        ) : filteredDocs.length === 0 ? (
          <View style={styles.centered}>
            <View style={styles.emptyCircleMuted}>
              <FileText size={40} color={colors.subtle} />
            </View>
            <Text style={styles.emptyTitle}>Sin documentos</Text>
            <Text style={styles.emptySubtitle}>
              No se encontraron órdenes con el filtro o término de búsqueda aplicado.
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            {filteredDocs.map((item) => (
              <PendingDocumentCard
                key={`${item.categoryKey}-${item.id}-${item.code}`}
                item={item}
                onNavigateAction={handleDocAction}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screenWrapper: { flex: 1, backgroundColor: colors.background },
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 10,
    padding: 12,
    borderRadius: radius.md,
    backgroundColor: colors.warningBg,
  },
  offlineText: { flex: 1, fontFamily: fonts.medium, fontSize: 12, color: colors.warningText },
  scrollContent: { padding: 16, gap: 14, paddingBottom: 32 },
  list: { gap: 12 },
  centered: { alignItems: 'center', justifyContent: 'center', paddingVertical: 56, gap: 10 },
  loadingText: { fontFamily: fonts.medium, fontSize: 14, color: colors.muted, marginTop: 8 },
  emptyCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primaryBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyCircleMuted: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: { fontFamily: fonts.semibold, fontSize: 18, color: colors.text },
  emptySubtitle: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.muted,
    textAlign: 'center',
    paddingHorizontal: 24,
    lineHeight: 18,
  },
});
