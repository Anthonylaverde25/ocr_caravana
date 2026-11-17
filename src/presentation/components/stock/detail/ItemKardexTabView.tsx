import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { ArrowDownLeft, ArrowUpRight, DollarSign } from 'lucide-react-native';
import { isPositiveText } from '../../../../core/stock/decimal';
import { formatDate, formatMoney, formatQuantity, formatUnitCost } from '../../../../core/stock/format';
import { KardexRow } from '../../../../core/stock/types';
import { colors, fonts, radius } from '../../../reader/theme';

interface ItemKardexTabViewProps {
  rows: KardexRow[];
  unitSymbol: string;
  loading: boolean;
  onSelectDocumentId?: (documentId: number) => void;
}

export function ItemKardexTabView({
  rows,
  unitSymbol,
  loading,
  onSelectDocumentId,
}: ItemKardexTabViewProps) {
  if (loading) {
    return (
      <View style={styles.loadingRow}>
        <ActivityIndicator size="small" color={colors.primary} />
        <Text style={styles.loadingText}>Consultando movimientos del Kardex…</Text>
      </View>
    );
  }

  if (rows.length === 0) {
    return (
      <Text style={styles.emptyText}>
        Este artículo todavía no registra movimientos en el Kardex.
      </Text>
    );
  }

  return (
    <View style={styles.section}>
      <Text style={styles.helperCaption}>
        Movimientos en orden de carga (más recientes primero) con el saldo y costo promedio resultante. Tocá un movimiento para abrir su operación.
      </Text>
      {rows.map((row) => {
        const isValuation = row.direction === 0;
        const isIn = row.direction > 0;
        const hasUnvalued = isPositiveText(row.unvaluedQuantity);
        const hasUnvaluedBalance = isPositiveText(row.unvaluedBalanceAfter);

        return (
          <TouchableOpacity
            key={row.id}
            style={styles.kardexCard}
            activeOpacity={onSelectDocumentId ? 0.75 : 1}
            onPress={() => onSelectDocumentId?.(row.documentId)}
          >
            <View style={styles.kardexTop}>
              <View style={styles.kardexLeft}>
                <View
                  style={[
                    styles.dirBadge,
                    isValuation ? styles.dirVal : isIn ? styles.dirIn : styles.dirOut,
                  ]}
                >
                  {isValuation ? (
                    <DollarSign size={13} color={colors.info} />
                  ) : isIn ? (
                    <ArrowDownLeft size={13} color={colors.primary} />
                  ) : (
                    <ArrowUpRight size={13} color={colors.danger} />
                  )}
                </View>
                <View style={styles.kardexTitleWrap}>
                  <Text style={styles.rowCardTitle} numberOfLines={1}>
                    {row.documentTypeLabel} #{row.documentNumber}
                  </Text>
                  <Text style={styles.rowCardMeta} numberOfLines={1}>
                    {[
                      formatDate(row.occurredAt),
                      row.batch ? `Lote: ${row.batch}` : null,
                      row.fiscalDocument?.provider || row.fiscalDocument?.label || null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                </View>
              </View>

              <View style={styles.kardexRight}>
                <Text
                  style={[
                    styles.kardexQty,
                    isValuation ? styles.qtyVal : isIn ? styles.qtyIn : styles.qtyOut,
                  ]}
                >
                  {isValuation
                    ? `+ ${formatMoney(row.totalCost)}`
                    : `${isIn ? '+' : '−'}${formatQuantity(row.quantity)} ${unitSymbol}`}
                </Text>
                <Text style={styles.kardexCost}>
                  {isValuation
                    ? 'Valorización'
                    : hasUnvalued || row.unitCost === null
                    ? 'Pendiente de factura'
                    : formatMoney(row.totalCost)}
                </Text>
              </View>
            </View>

            <View style={styles.kardexAfterRow}>
              <Text style={styles.kardexAfterText}>
                Saldo: {formatQuantity(row.balanceAfter)} {unitSymbol}
                {hasUnvaluedBalance
                  ? ` (${formatQuantity(row.unvaluedBalanceAfter)} s/val.)`
                  : ''}
              </Text>
              <Text style={styles.kardexAfterText}>
                CPP: {formatUnitCost(row.averageCostAfter)}
              </Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 14 },
  loadingText: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  emptyText: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, paddingVertical: 4 },
  section: { gap: 8 },
  helperCaption: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, lineHeight: 17 },
  kardexCard: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    padding: 11,
    gap: 6,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  kardexTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  kardexLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  dirBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dirIn: { backgroundColor: colors.primaryBg },
  dirOut: { backgroundColor: colors.dangerBg },
  dirVal: { backgroundColor: colors.infoBg },
  kardexTitleWrap: { flex: 1, gap: 1 },
  rowCardTitle: { fontFamily: fonts.semibold, fontSize: 13, color: colors.text },
  rowCardMeta: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  kardexRight: { alignItems: 'flex-end', gap: 1 },
  kardexQty: { fontFamily: fonts.bold, fontSize: 13 },
  qtyIn: { color: colors.primary },
  qtyOut: { color: colors.danger },
  qtyVal: { color: colors.info },
  kardexCost: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted },
  kardexAfterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 5,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  kardexAfterText: { fontFamily: fonts.medium, fontSize: 11, color: colors.textSecondary },
});
