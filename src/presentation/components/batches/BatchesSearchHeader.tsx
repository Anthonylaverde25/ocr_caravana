import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { OwnBatchStatusFilter, OwnBatchesKpiSummary } from '../../../core/batches/types';
import { colors, fonts, radius } from '../../reader/theme';
import { FilterChips } from '../ui/FilterChips';
import { SearchBar } from '../ui/SearchBar';

const BATCH_FILTERS: { value: OwnBatchStatusFilter; label: string }[] = [
  { value: 'ALL', label: 'Todos' },
  { value: 'ACTIVE', label: 'Activos' },
  { value: 'IN_SERVICE', label: 'En Entore' },
  { value: 'INACTIVE', label: 'Inactivos' },
];

interface BatchesSearchHeaderProps {
  kpis: OwnBatchesKpiSummary;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  filter: OwnBatchStatusFilter;
  onFilterChange: (filter: OwnBatchStatusFilter) => void;
}

export function BatchesSearchHeader({
  kpis,
  searchQuery,
  onSearchChange,
  filter,
  onFilterChange,
}: BatchesSearchHeaderProps) {
  const metrics = [
    { label: 'Lotes Propios', value: kpis.totalBatches },
    { label: 'Total Cabezas', value: kpis.totalHeads },
    { label: 'En Entore', value: kpis.inServiceCount },
  ];

  return (
    <View>
      <View style={styles.green}>
        <View style={styles.tiles}>
          {metrics.map((metric) => (
            <View key={metric.label} style={styles.tile}>
              <Text style={styles.tileLabel} numberOfLines={1}>
                {metric.label}
              </Text>
              <Text style={styles.tileValue}>{metric.value}</Text>
            </View>
          ))}
        </View>
        <SearchBar
          value={searchQuery}
          onChange={onSearchChange}
          placeholder="Buscar lote, actividad o campo…"
        />
      </View>
      <FilterChips options={BATCH_FILTERS} value={filter} onChange={onFilterChange} />
    </View>
  );
}

const styles = StyleSheet.create({
  green: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 20,
    gap: 14,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
  },
  tiles: { flexDirection: 'row', gap: 10 },
  tile: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: 12,
    borderRadius: radius.md,
    backgroundColor: colors.onPrimaryGlass,
    borderWidth: 1,
    borderColor: colors.onPrimaryGlassBorder,
  },
  tileLabel: { fontFamily: fonts.regular, fontSize: 12, color: colors.onPrimaryMuted },
  tileValue: { fontFamily: fonts.semibold, fontSize: 22, color: colors.onPrimary },
});
