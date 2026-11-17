import React from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { RefreshCw } from 'lucide-react-native';
import { InputOption } from '../../../core/stock/conversion';
import { StockCountPreview } from '../../../core/stock/count';
import { formatMoney, formatQuantity } from '../../../core/stock/format';
import { StockCountDraft, StockItem } from '../../../core/stock/types';
import { colors, fonts, radius } from '../../reader/theme';

interface Props {
  items: StockItem[];
  selectedItem: StockItem | undefined;
  draft: StockCountDraft;
  options: InputOption[];
  preview: StockCountPreview;
  errors: Record<string, string>;
  staleConflict: { oldQuantity: string; newQuantity: string } | null;
  onSelectItem: (item: StockItem) => void;
  onChangeDraft: (patch: Partial<StockCountDraft>) => void;
}

export function StockCountFormBody({
  items,
  selectedItem,
  draft,
  options,
  preview,
  errors,
  staleConflict,
  onSelectItem,
  onChangeDraft,
}: Props) {
  const unitErr = errors.input_unit_id ?? errors.input_presentation_id;

  return (
    <View style={styles.container}>
      {staleConflict && (
        <View style={styles.conflictBox}>
          <RefreshCw size={16} color={colors.warningText} />
          <View style={{ flex: 1 }}>
            <Text style={styles.conflictTitle}>El saldo del sistema cambió en el servidor</Text>
            <Text style={styles.conflictText}>
              Pasó de {formatQuantity(staleConflict.oldQuantity, preview.unitSymbol)} a{' '}
              <Text style={styles.conflictStrong}>
                {formatQuantity(staleConflict.newQuantity, preview.unitSymbol)}
              </Text>
              . Revisá la nueva diferencia y confirmá nuevamente.
            </Text>
          </View>
        </View>
      )}

      <Text style={styles.label}>Artículo a controlar *</Text>
      <View style={styles.chipsWrap}>
        {items.map((item) => {
          const active = draft.itemId === item.id;
          return (
            <TouchableOpacity
              key={item.id}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => onSelectItem(item)}
            >
              <Text style={[styles.chipTitle, active && styles.chipTextActive]}>{item.name}</Text>
              <Text style={styles.chipSub}>
                Sistema: {formatQuantity(item.stock?.quantity ?? '0', item.unit?.symbol)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      {errors.item_id ? <Text style={styles.fieldErr}>{errors.item_id}</Text> : null}

      {selectedItem && (
        <>
          <Text style={styles.label}>Unidad o presentación contada *</Text>
          <View style={styles.chipsWrap}>
            {options.map((opt) => {
              const active = draft.inputSource === opt.value;
              return (
                <TouchableOpacity
                  key={opt.value}
                  style={[styles.pillChip, active && styles.chipActive]}
                  onPress={() => onChangeDraft({ inputSource: opt.value })}
                >
                  <Text style={[styles.chipTitle, active && styles.chipTextActive]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {unitErr ? <Text style={styles.fieldErr}>{unitErr}</Text> : null}

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Cantidad física contada *</Text>
              <TextInput
                style={styles.input}
                value={draft.countedQuantity}
                onChangeText={(countedQuantity) => onChangeDraft({ countedQuantity })}
                keyboardType="decimal-pad"
                placeholder="0"
                placeholderTextColor={colors.muted}
              />
              {errors.counted_quantity ? (
                <Text style={styles.fieldErr}>{errors.counted_quantity}</Text>
              ) : null}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Fecha del recuento *</Text>
              <TextInput
                style={styles.input}
                value={draft.occurredAt}
                onChangeText={(occurredAt) => onChangeDraft({ occurredAt })}
                placeholder="AAAA-MM-DD"
                placeholderTextColor={colors.muted}
              />
              {errors.occurred_at ? <Text style={styles.fieldErr}>{errors.occurred_at}</Text> : null}
            </View>
          </View>

          {preview.countedBase !== null && preview.differenceBase !== null && (
            <View
              style={[
                styles.previewCard,
                preview.hasDiscrepancy ? styles.previewWarn : styles.previewOk,
              ]}
            >
              <View style={styles.previewRow}>
                <Text style={styles.previewLabel}>En sistema:</Text>
                <Text style={styles.previewValue}>
                  {formatQuantity(preview.systemBase, preview.unitSymbol)}
                </Text>
              </View>
              <View style={styles.previewRow}>
                <Text style={styles.previewLabel}>Contado (base):</Text>
                <Text style={styles.previewValue}>
                  {formatQuantity(preview.countedBase, preview.unitSymbol)}
                </Text>
              </View>
              <View style={styles.previewRow}>
                <Text style={styles.previewLabel}>Diferencia:</Text>
                <Text
                  style={[
                    styles.previewValue,
                    preview.differenceBase < 0n && { color: colors.danger },
                    preview.differenceBase > 0n && { color: colors.primary },
                  ]}
                >
                  {preview.differenceBase > 0n ? '+' : ''}
                  {formatQuantity(preview.differenceBase, preview.unitSymbol)}
                  {preview.differenceValue !== null
                    ? ` (${formatMoney(preview.differenceValue)})`
                    : ''}
                </Text>
              </View>
            </View>
          )}

          <Text style={styles.label}>
            Motivo / Observación{' '}
            {preview.hasDiscrepancy ? '* (obligatorio por diferencia)' : '(opcional)'}
          </Text>
          <TextInput
            style={[styles.input, { minHeight: 56 }]}
            value={draft.reason}
            onChangeText={(reason) => onChangeDraft({ reason })}
            multiline
            placeholder={
              preview.hasDiscrepancy
                ? 'Explicá el motivo de la diferencia (rotura, merma, omisión...)'
                : 'Recuento periódico sin novedad...'
            }
            placeholderTextColor={colors.muted}
          />
          {errors.reason ? <Text style={styles.fieldErr}>{errors.reason}</Text> : null}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 10 },
  conflictBox: { flexDirection: 'row', gap: 10, backgroundColor: colors.warningBg, borderWidth: 1, borderColor: colors.warning, borderRadius: radius.md, padding: 10 },
  conflictTitle: { fontFamily: fonts.bold, fontSize: 12, color: colors.warningText },
  conflictText: { fontFamily: fonts.regular, fontSize: 11, color: colors.text, marginTop: 2 },
  conflictStrong: { fontFamily: fonts.bold, color: colors.warningText },
  label: { fontFamily: fonts.medium, fontSize: 11, color: colors.muted },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: radius.sm, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  pillChip: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primaryBg, borderColor: colors.primary },
  chipTitle: { fontFamily: fonts.semibold, fontSize: 12, color: colors.text },
  chipSub: { fontFamily: fonts.regular, fontSize: 10, color: colors.muted, marginTop: 1 },
  chipTextActive: { color: colors.primary },
  row: { flexDirection: 'row', gap: 8 },
  input: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderSubtle, borderRadius: radius.md, paddingHorizontal: 10, paddingVertical: 9, fontFamily: fonts.regular, fontSize: 13, color: colors.text },
  fieldErr: { fontFamily: fonts.medium, fontSize: 11, color: colors.danger },
  previewCard: { borderRadius: radius.md, padding: 12, gap: 4, borderWidth: 1 },
  previewOk: { backgroundColor: colors.successBg, borderColor: colors.success },
  previewWarn: { backgroundColor: colors.warningBg, borderColor: colors.warning },
  previewRow: { flexDirection: 'row', justifyContent: 'space-between' },
  previewLabel: { fontFamily: fonts.medium, fontSize: 12, color: colors.textSecondary },
  previewValue: { fontFamily: fonts.bold, fontSize: 12, color: colors.text },
});
