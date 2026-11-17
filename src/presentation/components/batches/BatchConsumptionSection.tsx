import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AlertTriangle, PackageMinus, Plus, Receipt } from 'lucide-react-native';
import { dec, isPositive } from '../../../core/stock/decimal';
import { formatDate, formatMoney, formatQuantity } from '../../../core/stock/format';
import { BatchConsumptionHistory, BatchHistoryRow } from '../../../core/stock/types';
import { StockApi } from '../../../infrastructure/api/StockApi';
import { colors, fonts, radius } from '../../reader/theme';

interface BatchConsumptionSectionProps {
  batchId: number;
  canConsume: boolean;
  reloadKey?: number;
  onRegisterConsumption: () => void;
}

export function BatchConsumptionSection({
  batchId,
  canConsume,
  reloadKey = 0,
  onRegisterConsumption,
}: BatchConsumptionSectionProps) {
  const [history, setHistory] = useState<BatchConsumptionHistory | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [fromCache, setFromCache] = useState<boolean>(false);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await StockApi.getBatchConsumptionHistory(batchId);
      setHistory(res.history);
      setFromCache(res.fromCache);
    } finally {
      setLoading(false);
    }
  }, [batchId]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory, reloadKey]);

  const rows: BatchHistoryRow[] = history?.rows ?? [];

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>Consumos & Servicios Imputados</Text>
        {canConsume && (
          <TouchableOpacity
            style={styles.consumeChipBtn}
            onPress={onRegisterConsumption}
            activeOpacity={0.8}
          >
            <Plus size={13} color={colors.primary} />
            <Text style={styles.consumeChipText}>Registrar consumo</Text>
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.loadingText}>Consultando consumos del lote…</Text>
        </View>
      ) : !history ? (
        <Text style={styles.emptyText}>No se pudo consultar el historial de consumos.</Text>
      ) : (
        <>
          <View style={styles.summaryGrid}>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Costo acumulado</Text>
              <Text style={styles.summaryValue}>{formatMoney(history.totalCost)}</Text>
            </View>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Costo / cabeza</Text>
              <Text style={styles.summaryValue}>{formatMoney(history.costPerHead)}</Text>
            </View>
          </View>

          {history.hasPendingCost && (
            <View style={styles.pendingBanner}>
              <AlertTriangle size={14} color={colors.warningText} />
              <Text style={styles.pendingBannerText}>
                Incluye unidades ingresadas por remito pendientes de factura comercial.
              </Text>
            </View>
          )}

          {history.byCategory.length > 0 && (
            <View style={styles.categoryWrap}>
              {history.byCategory.map((cat) => (
                <View key={cat.category} style={styles.categoryChip}>
                  <Text style={styles.categoryChipName}>{cat.category}</Text>
                  <Text style={styles.categoryChipAmount}>{formatMoney(cat.cost)}</Text>
                </View>
              ))}
            </View>
          )}

          {rows.length === 0 ? (
            <Text style={styles.emptyText}>
              Este lote todavía no tiene consumos de depósito ni servicios imputados.
            </Text>
          ) : (
            <View style={styles.rowsList}>
              {rows.slice(0, 8).map((row) => {
                const isVoided = Boolean(row.voided);
                const pendingQty = dec(row.pendingCostQuantity);
                const costPending = pendingQty !== null && isPositive(pendingQty);
                return (
                  <View
                    key={`${row.source}-${row.lineId}`}
                    style={[styles.rowItem, isVoided && styles.rowVoided]}
                  >
                    <View style={styles.rowIconWrap}>
                      {row.source === 'CONSUMPTION' ? (
                        <PackageMinus size={15} color={colors.primary} />
                      ) : (
                        <Receipt size={15} color={colors.info} />
                      )}
                    </View>
                    <View style={styles.rowBody}>
                      <View style={styles.rowTop}>
                        <Text
                          style={[styles.rowTitle, isVoided && styles.strikeText]}
                          numberOfLines={1}
                        >
                          {row.itemName}
                        </Text>
                        <Text
                          style={[
                            styles.rowAmount,
                            costPending && styles.rowAmountPending,
                            isVoided && styles.strikeText,
                          ]}
                        >
                          {costPending ? 'Costo pendiente' : formatMoney(row.cost)}
                        </Text>
                      </View>
                      <View style={styles.rowMeta}>
                        <Text style={styles.rowMetaText}>
                          {formatDate(row.occurredAt)} ·{' '}
                          {row.source === 'CONSUMPTION' ? 'Depósito' : 'Proveedor'}
                          {row.quantity
                            ? ` · ${formatQuantity(row.quantity)} ${row.unitSymbol || ''}`
                            : ''}
                        </Text>
                        {isVoided && <Text style={styles.voidedBadge}>Anulado</Text>}
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          {fromCache && (
            <Text style={styles.cacheCaption}>
              Mostrando último historial guardado en el dispositivo.
            </Text>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 10 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: colors.borderSubtle, paddingBottom: 6, gap: 8 },
  sectionTitle: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
  consumeChipBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.primaryBg, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill },
  consumeChipText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.primary },
  loadingBox: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10 },
  loadingText: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  emptyText: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, paddingVertical: 4 },
  summaryGrid: { flexDirection: 'row', gap: 10 },
  summaryCard: { flex: 1, backgroundColor: colors.surfaceMuted, borderRadius: radius.md, padding: 10, gap: 2, borderWidth: 1, borderColor: colors.borderSubtle },
  summaryLabel: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted },
  summaryValue: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  pendingBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.warningBg, borderRadius: radius.sm, padding: 8 },
  pendingBannerText: { flex: 1, fontFamily: fonts.regular, fontSize: 11, color: colors.warningText },
  categoryWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  categoryChip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.primaryBg, paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.sm },
  categoryChipName: { fontFamily: fonts.medium, fontSize: 11, color: colors.primary },
  categoryChipAmount: { fontFamily: fonts.bold, fontSize: 11, color: colors.primary },
  rowsList: { gap: 8 },
  rowItem: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surfaceMuted, borderRadius: radius.md, padding: 10 },
  rowVoided: { opacity: 0.55 },
  rowIconWrap: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  rowBody: { flex: 1, gap: 2 },
  rowTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  rowTitle: { flex: 1, fontFamily: fonts.medium, fontSize: 13, color: colors.text },
  rowAmount: { fontFamily: fonts.semibold, fontSize: 12, color: colors.text },
  rowAmountPending: { color: colors.warningText },
  rowMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  rowMetaText: { flex: 1, fontFamily: fonts.regular, fontSize: 11, color: colors.muted },
  voidedBadge: { fontFamily: fonts.semibold, fontSize: 10, color: colors.danger },
  strikeText: { textDecorationLine: 'line-through' },
  cacheCaption: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted },
});
