import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { AlertTriangle, CheckCircle2, ShieldAlert, Warehouse } from 'lucide-react-native';
import { dec, isNegative, isPositiveText, toApi } from '../../../../core/stock/decimal';
import { formatDate, formatMoney, formatQuantity, formatUnitCost } from '../../../../core/stock/format';
import { ItemStockView } from '../../../../core/stock/types';
import { readStockApiErrors, StockApi } from '../../../../infrastructure/api/StockApi';
import { colors, fonts, radius } from '../../../reader/theme';

interface ItemStockWarehouseTabProps {
  itemId: number;
  unitSymbol: string;
  stockView: ItemStockView | null;
  loading: boolean;
  onReload: () => void;
}

export function ItemStockWarehouseTab({
  itemId,
  unitSymbol,
  stockView,
  loading,
  onReload,
}: ItemStockWarehouseTabProps) {
  const mainWarehouse = stockView?.warehouses[0] ?? null;
  const [criticalText, setCriticalText] = useState<string>('');
  const [savingCritical, setSavingCritical] = useState<boolean>(false);
  const [criticalErr, setCriticalErr] = useState<string | null>(null);
  const [resolvingId, setResolvingId] = useState<number | null>(null);
  const [resolutionText, setResolutionText] = useState<string>('');
  const [submittingResolve, setSubmittingResolve] = useState<boolean>(false);

  useEffect(() => {
    setCriticalText(
      mainWarehouse?.criticalStock ? formatQuantity(mainWarehouse.criticalStock) : ''
    );
    setCriticalErr(null);
  }, [mainWarehouse?.criticalStock]);

  if (loading) {
    return (
      <View style={styles.loadingRow}>
        <ActivityIndicator size="small" color={colors.primary} />
        <Text style={styles.loadingText}>Consultando estado en depósito y partidas…</Text>
      </View>
    );
  }

  if (!stockView || stockView.warehouses.length === 0) {
    return (
      <View style={styles.emptyCard}>
        <Text style={styles.emptyText}>
          Todavía no tuvo movimientos en el almacén. Ingresa con un comprobante de compra o con el stock inicial.
        </Text>
      </View>
    );
  }

  const handleSaveCritical = async (warehouseId: number) => {
    const trimmed = criticalText.trim();
    const parsed = dec(trimmed);
    if (trimmed !== '' && (parsed === null || isNegative(parsed))) {
      setCriticalErr('Ingresá un número mayor o igual a 0, o dejalo vacío para no controlar.');
      return;
    }
    setSavingCritical(true);
    setCriticalErr(null);
    try {
      await StockApi.setCriticalStock(
        itemId,
        warehouseId,
        parsed === null ? null : toApi(parsed, 4)
      );
      onReload();
      Alert.alert(
        'Nivel crítico actualizado',
        parsed === null ? 'Se quitó la alerta de stock crítico.' : 'Umbral crítico guardado.'
      );
    } catch (err) {
      const parsedErr = readStockApiErrors(err, 'No se pudo guardar el nivel crítico.');
      setCriticalErr(parsedErr.fields.critical_stock || parsedErr.domain);
    } finally {
      setSavingCritical(false);
    }
  };

  const handleResolveIncident = async (incidentId: number) => {
    if (!resolutionText.trim()) return;
    setSubmittingResolve(true);
    try {
      await StockApi.resolveStockIncident(incidentId, resolutionText.trim());
      setResolvingId(null);
      setResolutionText('');
      onReload();
    } catch (err) {
      Alert.alert('Error', readStockApiErrors(err).domain ?? 'No se pudo resolver.');
    } finally {
      setSubmittingResolve(false);
    }
  };

  return (
    <View style={styles.container}>
      {stockView.warehouses.map((wh) => {
        const lots = stockView.pendingLots.filter((l) => l.warehouseId === wh.warehouse.id);
        const hasUnvalued = isPositiveText(wh.unvaluedQuantity);
        return (
          <View key={wh.warehouse.id} style={styles.card}>
            <View style={styles.cardHeader}>
              <Warehouse size={15} color={colors.primary} />
              <Text style={styles.cardTitle}>Depósito {wh.warehouse.name || 'MAIN'}</Text>
            </View>

            <View style={styles.metricsGrid}>
              <View style={styles.metricBox}>
                <Text style={styles.metricLabel}>Saldo físico</Text>
                <Text style={styles.metricVal}>{formatQuantity(wh.quantity, unitSymbol)}</Text>
              </View>
              <View style={styles.metricBox}>
                <Text style={styles.metricLabel}>Costo promedio</Text>
                <Text style={styles.metricVal}>{formatUnitCost(wh.averageUnitCost)}</Text>
              </View>
              {hasUnvalued && (
                <View style={[styles.metricBox, styles.warnBox]}>
                  <Text style={styles.metricLabel}>Sin valorizar</Text>
                  <Text style={styles.warnVal}>{formatQuantity(wh.unvaluedQuantity, unitSymbol)}</Text>
                </View>
              )}
              <View style={styles.metricBox}>
                <Text style={styles.metricLabel}>{hasUnvalued ? 'Valuado (s/pend.)' : 'Valuado total'}</Text>
                <Text style={styles.metricVal}>{formatMoney(wh.value)}</Text>
              </View>
            </View>

            {lots.length > 0 && (
              <View style={styles.pendingBox}>
                <View style={styles.pendingHeader}>
                  <AlertTriangle size={14} color={colors.warningText} />
                  <Text style={styles.pendingTitle}>Pendiente de valorizar (entró con remito sin precio):</Text>
                </View>
                {lots.map((lot) => (
                  <Text key={lot.deliveryNoteId} style={styles.pendingRowText}>
                    • {formatQuantity(lot.remainingQuantity, unitSymbol)} de {lot.deliveryNoteLabel} ({formatDate(lot.issuedAt)})
                    {isPositiveText(lot.consumedQuantity) ? ` · consumido: ${formatQuantity(lot.consumedQuantity, unitSymbol)}` : ''}
                  </Text>
                ))}
              </View>
            )}

            <View style={styles.criticalSection}>
              <Text style={styles.criticalLabel}>
                Nivel crítico ({unitSymbol}) · {wh.isBelowCritical ? 'En nivel crítico o por debajo' : 'Vacío = sin control'}
              </Text>
              <View style={styles.criticalRow}>
                <TextInput style={styles.criticalInput} value={criticalText} onChangeText={setCriticalText} keyboardType="decimal-pad" placeholder="Sin control" placeholderTextColor={colors.subtle} />
                <TouchableOpacity style={styles.saveBtn} onPress={() => handleSaveCritical(wh.warehouse.id)} disabled={savingCritical}>
                  <Text style={styles.saveBtnText}>{savingCritical ? '…' : 'Guardar'}</Text>
                </TouchableOpacity>
              </View>
              {criticalErr && <Text style={styles.errText}>{criticalErr}</Text>}
            </View>
          </View>
        );
      })}

      {stockView.openIncidents.length > 0 && (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <ShieldAlert size={15} color={colors.warningText} />
            <Text style={styles.cardTitle}>Novedades abiertas ({stockView.openIncidents.length})</Text>
          </View>
          {stockView.openIncidents.map((inc) => (
            <View key={inc.id} style={styles.incidentBox}>
              <Text style={styles.incTitle}>{inc.typeLabel}</Text>
              <Text style={styles.incDetail}>{inc.detail}</Text>
              {inc.resolvesItself ? (
                <Text style={styles.incAuto}>Se cierra sola cuando el saldo se recupera.</Text>
              ) : resolvingId === inc.id ? (
                <View style={styles.resolveRow}>
                  <TextInput style={styles.criticalInput} value={resolutionText} onChangeText={setResolutionText} placeholder="Cómo se resolvió *" placeholderTextColor={colors.subtle} />
                  <TouchableOpacity style={styles.saveBtn} onPress={() => handleResolveIncident(inc.id)} disabled={submittingResolve}>
                    <CheckCircle2 size={14} color={colors.onPrimary} />
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity onPress={() => setResolvingId(inc.id)}>
                  <Text style={styles.resolveLink}>Resolver novedad</Text>
                </TouchableOpacity>
              )}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 14 },
  loadingText: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  emptyCard: { backgroundColor: colors.surfaceMuted, borderRadius: radius.md, padding: 12 },
  emptyText: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, lineHeight: 17 },
  card: { backgroundColor: colors.surfaceMuted, borderRadius: radius.md, padding: 12, gap: 10, borderWidth: 1, borderColor: colors.borderSubtle },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cardTitle: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
  metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  metricBox: { width: '47%', flexGrow: 1, backgroundColor: colors.surface, borderRadius: radius.sm, padding: 9, gap: 2 },
  warnBox: { backgroundColor: colors.warningBg },
  metricLabel: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted },
  metricVal: { fontFamily: fonts.bold, fontSize: 14, color: colors.primary },
  warnVal: { fontFamily: fonts.bold, fontSize: 14, color: colors.warningText },
  pendingBox: { backgroundColor: colors.warningBg, borderRadius: radius.sm, padding: 9, gap: 4 },
  pendingHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pendingTitle: { fontFamily: fonts.semibold, fontSize: 11, color: colors.warningText },
  pendingRowText: { fontFamily: fonts.regular, fontSize: 11, color: colors.warningText },
  criticalSection: { gap: 5, paddingTop: 4, borderTopWidth: 1, borderTopColor: colors.borderSubtle },
  criticalLabel: { fontFamily: fonts.medium, fontSize: 11, color: colors.textSecondary },
  criticalRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  criticalInput: { flex: 1, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 6, fontFamily: fonts.regular, fontSize: 13, color: colors.text },
  saveBtn: { backgroundColor: colors.primary, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill },
  saveBtnText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.onPrimary },
  errText: { fontFamily: fonts.regular, fontSize: 11, color: colors.danger },
  incidentBox: { backgroundColor: colors.surface, borderRadius: radius.sm, padding: 10, gap: 3 },
  incTitle: { fontFamily: fonts.semibold, fontSize: 12, color: colors.text },
  incDetail: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  incAuto: { fontFamily: fonts.regular, fontSize: 11, color: colors.warningText },
  resolveLink: { fontFamily: fonts.semibold, fontSize: 12, color: colors.primary, paddingTop: 2 },
  resolveRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 4 },
});
