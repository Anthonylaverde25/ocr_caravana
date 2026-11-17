import React, { useCallback, useEffect, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ClipboardCheck,
  Edit3,
  History,
  Layers,
  PackageMinus,
  Warehouse,
  X,
} from 'lucide-react-native';
import { ItemStockView, KardexRow, StockItem, StockItemDetail } from '../../../core/stock/types';
import { StockApi } from '../../../infrastructure/api/StockApi';
import { colors, fonts, radius } from '../../reader/theme';
import { ItemCatalogInfoTab } from './detail/ItemCatalogInfoTab';
import { ItemKardexTabView } from './detail/ItemKardexTabView';
import { ItemStockWarehouseTab } from './detail/ItemStockWarehouseTab';

interface StockItemDetailModalProps {
  item: StockItem | null;
  onClose: () => void;
  onConsumeItem: (item: StockItem) => void;
  onCountItem?: (item: StockItem) => void;
  onEditItem?: (item: StockItemDetail) => void;
  onOpenDocumentId?: (documentId: number) => void;
}

type DetailTab = 'STOCK' | 'KARDEX' | 'INFO';

export function StockItemDetailModal({
  item,
  onClose,
  onConsumeItem,
  onCountItem,
  onEditItem,
  onOpenDocumentId,
}: StockItemDetailModalProps) {
  const [tab, setTab] = useState<DetailTab>('STOCK');
  const [detail, setDetail] = useState<StockItemDetail | null>(null);
  const [stockView, setStockView] = useState<ItemStockView | null>(null);
  const [kardexRows, setKardexRows] = useState<KardexRow[]>([]);
  const [loadingInfo, setLoadingInfo] = useState<boolean>(false);
  const [loadingStock, setLoadingStock] = useState<boolean>(false);
  const [loadingKardex, setLoadingKardex] = useState<boolean>(false);

  const loadItemData = useCallback((targetItem: StockItem) => {
    setLoadingInfo(true);
    StockApi.getItemDetail(targetItem.id)
      .then(setDetail)
      .catch(() => {})
      .finally(() => setLoadingInfo(false));

    if (targetItem.trackStock) {
      setLoadingStock(true);
      StockApi.getItemStock(targetItem.id)
        .then(setStockView)
        .catch(() => {})
        .finally(() => setLoadingStock(false));

      setLoadingKardex(true);
      StockApi.getItemKardex(targetItem.id)
        .then((res) => setKardexRows(res.rows))
        .catch(() => {})
        .finally(() => setLoadingKardex(false));
    }
  }, []);

  useEffect(() => {
    if (!item) {
      setDetail(null);
      setStockView(null);
      setKardexRows([]);
      return;
    }
    setTab(item.trackStock ? 'STOCK' : 'INFO');
    loadItemData(item);
  }, [item, loadItemData]);

  if (!item) return null;

  const target = detail ?? item;
  const unitSym = target.unit?.symbol || target.unit?.name || 'u.';

  return (
    <Modal visible={Boolean(item)} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.headerTitleWrap}>
              <Text style={styles.title} numberOfLines={1}>
                {target.name}
              </Text>
              <Text style={styles.subtitle}>
                {target.category?.name || 'Sin categoría'} · Unidad base: {unitSym}
              </Text>
            </View>
            <View style={styles.headerRight}>
              {detail && onEditItem && (
                <TouchableOpacity
                  style={styles.iconBtn}
                  onPress={() => {
                    onClose();
                    onEditItem(detail);
                  }}
                >
                  <Edit3 size={17} color={colors.primary} />
                </TouchableOpacity>
              )}
              <TouchableOpacity style={styles.iconBtn} onPress={onClose}>
                <X size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.tabSwitchRow}>
            {target.trackStock && (
              <TouchableOpacity
                style={[styles.tabBtn, tab === 'STOCK' && styles.tabBtnActive]}
                onPress={() => setTab('STOCK')}
              >
                <Warehouse size={13} color={tab === 'STOCK' ? colors.primary : colors.muted} />
                <Text style={[styles.tabBtnText, tab === 'STOCK' && styles.tabBtnTextActive]}>
                  Stock
                </Text>
              </TouchableOpacity>
            )}
            {target.trackStock && (
              <TouchableOpacity
                style={[styles.tabBtn, tab === 'KARDEX' && styles.tabBtnActive]}
                onPress={() => setTab('KARDEX')}
              >
                <History size={13} color={tab === 'KARDEX' ? colors.primary : colors.muted} />
                <Text style={[styles.tabBtnText, tab === 'KARDEX' && styles.tabBtnTextActive]}>
                  Kardex ({kardexRows.length})
                </Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[styles.tabBtn, tab === 'INFO' && styles.tabBtnActive]}
              onPress={() => setTab('INFO')}
            >
              <Layers size={13} color={tab === 'INFO' ? colors.primary : colors.muted} />
              <Text style={[styles.tabBtnText, tab === 'INFO' && styles.tabBtnTextActive]}>
                Ficha & Prov.
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
            {tab === 'STOCK' && target.trackStock ? (
              <ItemStockWarehouseTab
                itemId={target.id}
                unitSymbol={unitSym}
                stockView={stockView}
                loading={loadingStock}
                onReload={() => loadItemData(target)}
              />
            ) : tab === 'KARDEX' && target.trackStock ? (
              <ItemKardexTabView
                rows={kardexRows}
                unitSymbol={unitSym}
                loading={loadingKardex}
                onSelectDocumentId={
                  onOpenDocumentId
                    ? (docId) => {
                        onClose();
                        onOpenDocumentId(docId);
                      }
                    : undefined
                }
              />
            ) : (
              <ItemCatalogInfoTab
                detail={detail}
                unitSymbol={unitSym}
                loading={loadingInfo}
                onReload={() => loadItemData(target)}
              />
            )}
          </ScrollView>

          {target.trackStock && (
            <View style={styles.footer}>
              {onCountItem && (
                <TouchableOpacity
                  style={styles.countBtn}
                  onPress={() => {
                    onClose();
                    onCountItem(item);
                  }}
                >
                  <ClipboardCheck size={16} color={colors.primary} />
                  <Text style={styles.countBtnText}>Recuento físico</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={styles.consumeBtn}
                onPress={() => {
                  onClose();
                  onConsumeItem(item);
                }}
              >
                <PackageMinus size={16} color={colors.onPrimary} />
                <Text style={styles.consumeBtnText}>Consumir</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, maxHeight: '90%', paddingBottom: 24 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 18, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
  headerTitleWrap: { flex: 1, gap: 2 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontFamily: fonts.bold, fontSize: 18, color: colors.text },
  subtitle: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted },
  iconBtn: { padding: 6, borderRadius: radius.pill, backgroundColor: colors.surfaceMuted },
  tabSwitchRow: { flexDirection: 'row', paddingHorizontal: 20, paddingTop: 10, gap: 8 },
  tabBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: colors.surfaceMuted, borderWidth: 1, borderColor: colors.border },
  tabBtnActive: { backgroundColor: colors.primaryBg, borderColor: colors.primary },
  tabBtnText: { fontFamily: fonts.medium, fontSize: 12, color: colors.textSecondary },
  tabBtnTextActive: { fontFamily: fonts.semibold, color: colors.primary },
  body: { padding: 20, gap: 14 },
  footer: { flexDirection: 'row', gap: 10, paddingHorizontal: 20, paddingTop: 12 },
  countBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: colors.primaryBg, borderWidth: 1, borderColor: colors.primary, borderRadius: radius.pill, paddingVertical: 13 },
  countBtnText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.primary },
  consumeBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: colors.primary, borderRadius: radius.pill, paddingVertical: 13 },
  consumeBtnText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.onPrimary },
});
