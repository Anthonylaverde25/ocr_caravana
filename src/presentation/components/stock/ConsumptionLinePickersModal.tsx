import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Search, X } from 'lucide-react-native';
import { InputOption } from '../../../core/stock/conversion';
import { formatQuantity } from '../../../core/stock/format';
import { StockItem } from '../../../core/stock/types';
import { colors, common, fonts, radius } from '../../reader/theme';

interface Props {
  itemModalOpen: boolean;
  onCloseItemModal: () => void;
  unitModalOpen: boolean;
  onCloseUnitModal: () => void;
  items: StockItem[];
  selectedItem: StockItem | undefined;
  selectedSource: string;
  options: InputOption[];
  onPickItem: (item: StockItem) => void;
  onPickSource: (source: string) => void;
}

export function ConsumptionLinePickersModal({
  itemModalOpen,
  onCloseItemModal,
  unitModalOpen,
  onCloseUnitModal,
  items,
  selectedItem,
  selectedSource,
  options,
  onPickItem,
  onPickSource,
}: Props) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        i.code.toLowerCase().includes(q) ||
        Boolean(i.category?.path.toLowerCase().includes(q))
    );
  }, [items, searchQuery]);

  return (
    <>
      <Modal
        visible={itemModalOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={onCloseItemModal}
      >
        <View style={[common.screen, { paddingTop: 14 }]}>
          <View style={styles.modalHeader}>
            <Text style={common.title}>Elegí el artículo</Text>
            <Pressable onPress={onCloseItemModal} style={styles.closeBtn}>
              <X size={18} color={colors.text} />
            </Pressable>
          </View>

          <View style={styles.searchBox}>
            <Search size={16} color={colors.muted} />
            <TextInput
              style={styles.searchInput}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Buscar por nombre, código o categoría…"
              placeholderTextColor={colors.subtle}
              autoFocus
            />
          </View>

          <FlatList
            data={filteredItems}
            keyExtractor={(i) => String(i.id)}
            contentContainerStyle={styles.modalList}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => {
              const isSelected = item.id === selectedItem?.id;
              const hasAlert = Boolean(item.stock?.hasNegative || item.stock?.hasCritical);
              return (
                <TouchableOpacity
                  style={[styles.optionCard, isSelected && styles.optionCardActive]}
                  onPress={() => {
                    onPickItem(item);
                    setSearchQuery('');
                    onCloseItemModal();
                  }}
                >
                  <View style={styles.optionTopRow}>
                    <Text style={styles.optionTitle}>{item.name}</Text>
                    <Text style={styles.optionCode}>{item.code}</Text>
                  </View>
                  <View style={styles.optionBottomRow}>
                    <Text style={styles.optionMeta}>{item.category?.path ?? 'Sin categoría'}</Text>
                    <Text style={[styles.optionStock, hasAlert && styles.optionStockAlert]}>
                      Saldo: {formatQuantity(item.stock?.quantity ?? '0', item.unit?.symbol)}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            }}
            ListEmptyComponent={<Text style={common.muted}>No se encontraron artículos con stock.</Text>}
          />
        </View>
      </Modal>

      <Modal
        visible={unitModalOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={onCloseUnitModal}
      >
        <View style={[common.screen, { paddingTop: 14 }]}>
          <View style={styles.modalHeader}>
            <View style={{ flex: 1 }}>
              <Text style={common.title}>Unidad o presentación</Text>
              <Text style={common.muted}>{selectedItem?.name}</Text>
            </View>
            <Pressable onPress={onCloseUnitModal} style={styles.closeBtn}>
              <X size={18} color={colors.text} />
            </Pressable>
          </View>

          <FlatList
            data={options}
            keyExtractor={(o) => o.value}
            contentContainerStyle={styles.modalList}
            renderItem={({ item: opt }) => {
              const isSelected = opt.value === selectedSource;
              return (
                <TouchableOpacity
                  style={[styles.optionCard, isSelected && styles.optionCardActive]}
                  onPress={() => {
                    onPickSource(opt.value);
                    onCloseUnitModal();
                  }}
                >
                  <Text style={styles.optionTitle}>{opt.label}</Text>
                  <Text style={styles.optionMeta}>
                    {opt.kind === 'presentation'
                      ? `Presentación comercial · Equivale a ${formatQuantity(opt.factor, selectedItem?.unit?.symbol)} c/u`
                      : 'Unidad de medida'}
                  </Text>
                </TouchableOpacity>
              );
            }}
            ListEmptyComponent={<Text style={common.muted}>Cargando presentaciones y unidades…</Text>}
          />
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
  closeBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderSubtle },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 16, marginTop: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 8 },
  searchInput: { flex: 1, fontFamily: fonts.regular, fontSize: 14, color: colors.text },
  modalList: { padding: 16, gap: 10 },
  optionCard: { backgroundColor: colors.surface, borderRadius: radius.md, padding: 14, gap: 4, borderWidth: 1, borderColor: colors.borderSubtle },
  optionCardActive: { borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.primaryBg },
  optionTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  optionTitle: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text, flex: 1 },
  optionCode: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted },
  optionBottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  optionMeta: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, flex: 1 },
  optionStock: { fontFamily: fonts.semibold, fontSize: 12, color: colors.primary },
  optionStockAlert: { color: colors.danger },
});
