import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ClipboardCheck, PackageMinus } from 'lucide-react-native';
import { behaviorLabel } from '../../../core/stock/consumption';
import { averageOf } from '../../../core/stock/conversion';
import { formatQuantity, formatUnitCost } from '../../../core/stock/format';
import { StockItem } from '../../../core/stock/types';
import { colors, fonts, radius } from '../../reader/theme';

interface Props {
  item: StockItem;
  onPress: () => void;
  onConsume?: () => void;
  onCount?: () => void;
}

export function StockItemCard({ item, onPress, onConsume, onCount }: Props) {
  const isStocked = item.behavior === 'STOCKED_ARTICLE';
  const symbol = item.unit?.symbol ?? '';
  const avg = averageOf(item);
  const hasNegative = Boolean(item.stock?.hasNegative);
  const hasCritical = Boolean(item.stock?.hasCritical);

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.topRow}>
        <View style={{ flex: 1 }}>
          <View style={styles.badgesRow}>
            <View style={styles.behaviorBadge}>
              <Text style={styles.behaviorText}>{behaviorLabel(item.behavior)}</Text>
            </View>
            {item.category && (
              <Text style={styles.categoryText} numberOfLines={1}>
                {item.category.name}
              </Text>
            )}
            {!item.isActive && (
              <View style={styles.inactiveBadge}>
                <Text style={styles.inactiveText}>Inactivo</Text>
              </View>
            )}
          </View>
          <Text style={styles.name}>{item.name}</Text>
          {item.code ? <Text style={styles.meta}>Código: {item.code}</Text> : null}
        </View>

        {isStocked ? (
          <View style={styles.rightCol}>
            <Text
              style={[
                styles.stockQty,
                hasNegative && { color: colors.danger },
                !hasNegative && hasCritical && { color: colors.warningText },
              ]}
            >
              {formatQuantity(item.stock?.quantity ?? '0', symbol)}
            </Text>
            <Text style={styles.costText}>
              PPP {avg !== null ? formatUnitCost(avg) : '—'}/{symbol || 'u.'}
            </Text>
          </View>
        ) : (
          <View style={styles.rightCol}>
            <Text style={styles.nonStockTag}>
              {item.unit ? `Unidad: ${item.unit.symbol}` : 'Sin stock físico'}
            </Text>
          </View>
        )}
      </View>

      {isStocked && (onConsume || onCount) && (
        <View style={styles.actionsRow}>
          {onConsume && (
            <TouchableOpacity style={styles.actionBtn} onPress={onConsume}>
              <PackageMinus size={13} color={colors.primary} />
              <Text style={styles.actionText}>Consumir</Text>
            </TouchableOpacity>
          )}
          {onCount && (
            <TouchableOpacity style={styles.actionBtn} onPress={onCount}>
              <ClipboardCheck size={13} color={colors.textSecondary} />
              <Text style={[styles.actionText, { color: colors.textSecondary }]}>Recuento</Text>
            </TouchableOpacity>
          )}
          <View style={{ flex: 1 }} />
          <Text style={styles.detailLink}>Ficha 360° →</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderSubtle, padding: 12, gap: 8 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  badgesRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 3 },
  behaviorBadge: { backgroundColor: colors.primaryBg, paddingHorizontal: 7, paddingVertical: 2, borderRadius: radius.sm },
  behaviorText: { fontFamily: fonts.semibold, fontSize: 10, color: colors.primary },
  categoryText: { fontFamily: fonts.medium, fontSize: 11, color: colors.muted, maxWidth: 140 },
  inactiveBadge: { backgroundColor: colors.dangerBg, paddingHorizontal: 6, paddingVertical: 2, borderRadius: radius.sm },
  inactiveText: { fontFamily: fonts.semibold, fontSize: 10, color: colors.danger },
  name: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
  meta: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted, marginTop: 2 },
  rightCol: { alignItems: 'flex-end', justifyContent: 'center' },
  stockQty: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  costText: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted, marginTop: 2 },
  nonStockTag: { fontFamily: fonts.medium, fontSize: 11, color: colors.muted },
  actionsRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.borderSubtle },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 5, borderRadius: radius.sm, backgroundColor: colors.surfaceMuted },
  actionText: { fontFamily: fonts.semibold, fontSize: 11, color: colors.primary },
  detailLink: { fontFamily: fonts.semibold, fontSize: 11, color: colors.primary },
});
