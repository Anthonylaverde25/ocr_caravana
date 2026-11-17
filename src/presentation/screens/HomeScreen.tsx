import React, { useState, useCallback } from 'react';
import { View, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useReader } from '../reader/ReaderContext';
import { LocalRepo } from '../../infrastructure/storage/LocalRepo';
import { colors } from '../reader/theme';
import { AppHeader, HeaderBand } from '../components/AppHeader';
import { QuickActionsGrid } from '../components/home/QuickActionsGrid';
import { HerdHero } from '../components/home/HerdHero';
import { HerdCompositionCard } from '../components/home/HerdCompositionCard';
import { MangaSessionCard } from '../components/home/MangaSessionCard';
import { HerdSummaryApi, HerdSummaryResult } from '../../infrastructure/api/HerdSummaryApi';
import { BatchApi } from '../../infrastructure/api/BatchApi';
import { ShiftBufferSummary } from '../components/home/ShiftBufferSummary';

export function HomeScreen() {
  const navigation = useNavigation<any>();
  const { auth, online, status, profile, session } = useReader();
  const companyId = auth?.company.id;

  const [herd, setHerd] = useState<HerdSummaryResult>({ summary: null, fromCache: false });
  const [batchesCount, setBatchesCount] = useState<number | null>(null);
  const [loadingHerd, setLoadingHerd] = useState<boolean>(true);

  const [totalCount, setTotalCount] = useState<number>(0);
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const isConnected = status.state === 'connected';

  const refreshStats = useCallback(() => {
    const all = LocalRepo.getAll();
    const pending = LocalRepo.getPendingSync();
    setTotalCount(all.length);
    setPendingCount(pending.length);
  }, []);

  const loadHerd = useCallback(async () => {
    if (companyId === undefined) return;
    setLoadingHerd(true);
    try {
      const [herdRes, batchesRes] = await Promise.allSettled([
        HerdSummaryApi.get(companyId),
        BatchApi.listOwn(),
      ]);
      if (herdRes.status === 'fulfilled') {
        setHerd(herdRes.value);
      }
      if (batchesRes.status === 'fulfilled') {
        setBatchesCount(batchesRes.value.batches.length);
      }
    } finally {
      setLoadingHerd(false);
    }
  }, [companyId]);

  const loadAll = useCallback(async () => {
    refreshStats();
    await loadHerd();
    setRefreshing(false);
  }, [refreshStats, loadHerd]);

  useFocusEffect(
    useCallback(() => {
      void loadAll();
    }, [loadAll])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void loadAll();
  }, [loadAll]);

  return (
    <View style={styles.screenWrapper}>
      <AppHeader greeting extended />

      <ScrollView
        contentContainerStyle={styles.container}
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
        <HeaderBand />

        <HerdHero
          summary={herd.summary}
          loading={loadingHerd}
          fromCache={herd.fromCache}
          companyName={auth?.company.name ?? 'tu establecimiento'}
          batchesCount={batchesCount}
          onOpenBatches={() => navigation.navigate('OwnBatchesScreen')}
        />

        <HerdCompositionCard
          demographics={herd.summary?.by_sex}
          loading={loadingHerd}
        />

        <MangaSessionCard
          session={session}
          online={online}
          isConnected={isConnected}
          profileDisplayName={profile.displayName}
          onOpenReader={() =>
            // Without a session the reader flow starts by connecting the wand, unless it already is.
            session
              ? navigation.navigate('Lector')
              : navigation.navigate('Lector', { screen: isConnected ? 'SessionHeader' : 'Connect' })
          }
        />

        <QuickActionsGrid onNavigate={(route) => navigation.navigate(route)} />

        <ShiftBufferSummary
          totalCount={totalCount}
          pendingCount={pendingCount}
          onOpenHistory={() => navigation.navigate('Historial')}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screenWrapper: { flex: 1, backgroundColor: colors.background },
  container: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 32, gap: 24 },
});
