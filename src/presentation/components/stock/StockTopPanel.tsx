import React from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import {
  ClipboardCheck,
  Layers,
  PackageMinus,
  PlusCircle,
  Search,
  X,
} from 'lucide-react-native';
import { formatMoney } from '../../../core/stock/format';
import { ItemBehavior } from '../../../core/stock/types';
import { colors, fonts, radius } from '../../reader/theme';

export type StockSectionTab = 'items' | 'operations' | 'incidents' | 'providers';
export type CatalogBehaviorFilter = 'STOCKED_ONLY' | 'ALL' | ItemBehavior;

interface Props {
  totalValuation: bigint;
  stockedCount: number;
  alertCount: number;
  activeTab: StockSectionTab;
  onChangeTab: (tab: StockSectionTab) => void;
  search: string;
  onChangeSearch: (value: string) => void;
  behaviorFilter: CatalogBehaviorFilter;
  onChangeBehaviorFilter: (filter: CatalogBehaviorFilter) => void;
  onOpenConsumption: () => void;
  onOpenCount: () => void;
  onOpenInitialStock: () => void;
  onOpenCreateItem: () => void;
}

const BEHAVIOR_CHIPS: Array<{ value: CatalogBehaviorFilter; label: string }> = [
  { value: 'STOCKED_ONLY', label: 'Stock físico' },
  { value: 'ALL', label: 'Todo el catálogo' },
  { value: 'EXPENSE_ARTICLE', label: 'Gastos directos' },
  { value: 'SERVICE', label: 'Servicios' },
];

export function StockTopPanel({
  totalValuation,
  stockedCount,
  alertCount,
  activeTab,
  onChangeTab,
  search,
  onChangeSearch,
  behaviorFilter,
  onChangeBehaviorFilter,
  onOpenConsumption,
  onOpenCount,
  onOpenInitialStock,
  onOpenCreateItem,
}: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.kpiRow}>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Valuación stock</Text>
          <Text style={styles.kpiValue}>{formatMoney(totalValuation)}</Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Insumos activos</Text>
          <Text style={styles.kpiValue}>{stockedCount}</Text>
        </View>
        <View style={[styles.kpiCard, alertCount > 0 && styles.kpiAlert]}>
          <Text style={styles.kpiLabel}>Alertas stock</Text>
          <Text style={[styles.kpiValue, alertCount > 0 && { color: colors.warningText }]}>
            {alertCount}
          </Text>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.actionsBar}
      >
        <TouchableOpacity style={styles.primaryAction} onPress={onOpenConsumption}>
          <PackageMinus size={14} color={colors.onPrimary} />
          <Text style={styles.primaryActionText}>Registrar consumo</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.secondaryAction} onPress={onOpenCount}>
          <ClipboardCheck size={14} color={colors.primary} />
          <Text style={styles.secondaryActionText}>Recuento físico</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.secondaryAction} onPress={onOpenInitialStock}>
          <Layers size={14} color={colors.primary} />
          <Text style={styles.secondaryActionText}>Stock inicial</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.secondaryAction} onPress={onOpenCreateItem}>
          <PlusCircle size={14} color={colors.primary} />
          <Text style={styles.secondaryActionText}>Nuevo ítem</Text>
        </TouchableOpacity>
      </ScrollView>

      <View style={styles.tabsRow}>
        {[
          { key: 'items' as const, label: 'Catálogo & Stock' },
          { key: 'operations' as const, label: 'Operaciones' },
          { key: 'incidents' as const, label: 'Novedades' },
          { key: 'providers' as const, label: 'Proveedores' },
        ].map((tab) => {
          const active = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tabBtn, active && styles.tabBtnActive]}
              onPress={() => onChangeTab(tab.key)}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{tab.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {activeTab === 'items' && (
        <>
          <View style={styles.searchBox}>
            <Search size={15} color={colors.muted} />
            <TextInput
              style={styles.searchInput}
              value={search}
              onChangeText={onChangeSearch}
              placeholder="Buscar por nombre, código o categoría..."
              placeholderTextColor={colors.muted}
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => onChangeSearch('')}>
                <X size={15} color={colors.muted} />
              </TouchableOpacity>
            )}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {BEHAVIOR_CHIPS.map((chip) => {
              const active = behaviorFilter === chip.value;
              return (
                <TouchableOpacity
                  key={chip.value}
                  style={[styles.filterChip, active && styles.filterChipActive]}
                  onPress={() => onChangeBehaviorFilter(chip.value)}
                >
                  <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                    {chip.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 10 },
  kpiRow: { flexDirection: 'row', gap: 8 },
  kpiCard: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderSubtle, padding: 10 },
  kpiAlert: { borderColor: colors.warning, backgroundColor: colors.warningBg },
  kpiLabel: { fontFamily: fonts.medium, fontSize: 10, color: colors.muted },
  kpiValue: { fontFamily: fonts.bold, fontSize: 14, color: colors.text, marginTop: 2 },
  actionsBar: { gap: 8 },
  primaryAction: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.primary, paddingHorizontal: 13, paddingVertical: 9, borderRadius: radius.pill },
  primaryActionText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.onPrimary },
  secondaryAction: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12, paddingVertical: 9, borderRadius: radius.pill },
  secondaryActionText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.primary },
  tabsRow: { flexDirection: 'row', backgroundColor: colors.surfaceMuted, borderRadius: radius.md, padding: 3, gap: 3 },
  tabBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: radius.sm },
  tabBtnActive: { backgroundColor: colors.surface },
  tabText: { fontFamily: fonts.medium, fontSize: 11, color: colors.muted },
  tabTextActive: { fontFamily: fonts.semibold, color: colors.primary },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderSubtle, paddingHorizontal: 10, paddingVertical: 8 },
  searchInput: { flex: 1, fontFamily: fonts.regular, fontSize: 13, color: colors.text },
  filterRow: { gap: 6 },
  filterChip: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  filterChipActive: { backgroundColor: colors.primaryBg, borderColor: colors.primary },
  filterChipText: { fontFamily: fonts.medium, fontSize: 11, color: colors.textSecondary },
  filterChipTextActive: { fontFamily: fonts.semibold, color: colors.primary },
});
