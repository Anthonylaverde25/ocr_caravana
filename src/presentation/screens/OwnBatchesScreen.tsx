import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Boxes, CloudOff, PackageMinus } from 'lucide-react-native';
import { OwnBatch, OwnBatchStatusFilter } from '../../core/batches/types';
import { calculateOwnBatchesKpis, filterOwnBatches } from '../../core/batches/ownBatches';
import { BatchApi } from '../../infrastructure/api/BatchApi';
import { errorMessage } from '../../infrastructure/api/ApiClient';
import { useReader } from '../reader/ReaderContext';
import { AppHeader } from '../components/AppHeader';
import { BatchesSearchHeader } from '../components/batches/BatchesSearchHeader';
import { OwnBatchCard } from '../components/batches/OwnBatchCard';
import { BatchDetailModal } from '../components/batches/BatchDetailModal';
import { RegisterConsumptionModal } from '../components/stock/RegisterConsumptionModal';
import { colors, fonts, radius } from '../reader/theme';

export function OwnBatchesScreen() {
  const navigation = useNavigation<any>();
  const { auth } = useReader();
  const companyId = auth?.company.id;
  const companyName = auth?.company.name;

  const [batches, setBatches] = useState<OwnBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [offlineSince, setOfflineSince] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<OwnBatchStatusFilter>('ALL');
  const [selectedBatch, setSelectedBatch] = useState<OwnBatch | null>(null);
  const [consumptionModalOpen, setConsumptionModalOpen] = useState(false);
  const [consumptionTargetBatch, setConsumptionTargetBatch] = useState<OwnBatch | null>(null);
  const [consumptionReloadKey, setConsumptionReloadKey] = useState(0);

  const loadData = useCallback(async () => {
    try {
      setErrorMsg(null);
      const { batches: list, offlineSince: savedAt } = await BatchApi.listOwn(companyId);
      setBatches(list);
      setOfflineSince(savedAt);
    } catch (err) {
      setErrorMsg(`No se pudo sincronizar con el sistema (${errorMessage(err)}). Deslizá para reintentar.`);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [companyId]);

  useFocusEffect(
    useCallback(() => {
      void loadData();
    }, [loadData])
  );

  const onRefresh = () => {
    setRefreshing(true);
    void loadData();
  };

  const kpis = useMemo(() => calculateOwnBatchesKpis(batches), [batches]);

  const filteredBatches = useMemo(
    () => filterOwnBatches(batches, searchQuery, statusFilter),
    [batches, searchQuery, statusFilter]
  );

  const handleSelectForReader = (batch: OwnBatch) => {
    navigation.navigate('MainTabs', {
      screen: 'Lector',
      params: { batch_id: batch.id, batch_name: batch.name },
    });
  };

  const handleOpenConsumption = (batch: OwnBatch | null) => {
    setConsumptionTargetBatch(batch);
    setConsumptionModalOpen(true);
  };

  return (
    <View style={styles.screenWrapper}>
      <AppHeader
        title="Lotes Propios"
        subtitle={companyName || 'Control de tropas y rodeos en finca'}
        extended
        onBack={() => navigation.goBack()}
        rightElement={
          <TouchableOpacity
            style={styles.headerConsumeBtn}
            onPress={() => handleOpenConsumption(null)}
            activeOpacity={0.8}
          >
            <PackageMinus size={15} color={colors.onPrimary} />
            <Text style={styles.headerConsumeBtnText}>Consumo</Text>
          </TouchableOpacity>
        }
      />

      <BatchesSearchHeader
        kpis={kpis}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        filter={statusFilter}
        onFilterChange={setStatusFilter}
      />

      {offlineSince && (
        <View style={styles.offlineBanner}>
          <CloudOff size={15} color={colors.warningText} />
          <Text style={styles.offlineText}>
            Sin conexión: datos guardados el {new Date(offlineSince).toLocaleString('es-AR')}. Deslizá para actualizar.
          </Text>
        </View>
      )}

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
      >
        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.emptySubtitle}>Cargando lotes propios…</Text>
          </View>
        ) : errorMsg && batches.length === 0 ? (
          <View style={styles.centered}>
            <CloudOff size={40} color={colors.danger} />
            <Text style={styles.emptyTitle}>Sin conexión</Text>
            <Text style={styles.emptySubtitle}>{errorMsg}</Text>
          </View>
        ) : filteredBatches.length === 0 ? (
          <View style={styles.centered}>
            <Boxes size={40} color={colors.subtle} />
            <Text style={styles.emptyTitle}>Sin lotes encontrados</Text>
            <Text style={styles.emptySubtitle}>
              {searchQuery || statusFilter !== 'ALL'
                ? 'No hay lotes propios que coincidan con la búsqueda o el filtro.'
                : 'No tenés lotes propios registrados en la compañía.'}
            </Text>
          </View>
        ) : (
          filteredBatches.map((batch) => (
            <OwnBatchCard
              key={batch.id}
              batch={batch}
              companyName={companyName}
              onViewDetails={setSelectedBatch}
              onSelectForReader={handleSelectForReader}
              onRegisterConsumption={(target) => handleOpenConsumption(target)}
            />
          ))
        )}
      </ScrollView>

      {/* Zootechnical Details Modal */}
      <BatchDetailModal
        batch={selectedBatch}
        companyName={companyName}
        consumptionReloadKey={consumptionReloadKey}
        onClose={() => setSelectedBatch(null)}
        onSelectForReader={handleSelectForReader}
        onRegisterConsumption={(target) => handleOpenConsumption(target)}
      />

      {/* Register Consumption Modal */}
      <RegisterConsumptionModal
        visible={consumptionModalOpen}
        batch={consumptionTargetBatch}
        onClose={() => setConsumptionModalOpen(false)}
        onSuccess={() => {
          setConsumptionReloadKey((prev) => prev + 1);
          void loadData();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screenWrapper: { flex: 1, backgroundColor: colors.background },
  scrollContent: { padding: 16, paddingTop: 12, paddingBottom: 32, gap: 14 },
  headerConsumeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.onPrimaryGlass,
    borderWidth: 1,
    borderColor: colors.onPrimaryGlassBorder,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
  },
  headerConsumeBtnText: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    color: colors.onPrimary,
  },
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
  offlineText: { flex: 1, fontFamily: fonts.regular, fontSize: 12, color: colors.warningText },
  centered: { alignItems: 'center', justifyContent: 'center', paddingVertical: 56, paddingHorizontal: 16, gap: 8 },
  emptyTitle: { fontFamily: fonts.semibold, fontSize: 16, color: colors.text },
  emptySubtitle: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted, textAlign: 'center' },
});
