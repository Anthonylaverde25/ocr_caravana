import React, { useMemo } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Trash2 } from 'lucide-react-native';
import { inputOptions } from '../../../core/stock/conversion';
import { formatMoney, formatQuantity } from '../../../core/stock/format';
import { isBlankInitialStock, previewInitialStockLine } from '../../../core/stock/initialStock';
import {
  InitialStockLine,
  ItemPresentation,
  StockItem,
  UnitOfMeasure,
} from '../../../core/stock/types';
import { colors, fonts, radius } from '../../reader/theme';

interface Props {
  index: number;
  line: InitialStockLine;
  items: StockItem[];
  units: UnitOfMeasure[];
  presentations: ItemPresentation[];
  errors: Record<string, string>;
  onSelectItem: (item: StockItem) => void;
  onChange: (patch: Partial<InitialStockLine>) => void;
  onRemove: () => void;
}

export function InitialStockLineCard({
  index,
  line,
  items,
  units,
  presentations,
  errors,
  onSelectItem,
  onChange,
  onRemove,
}: Props) {
  const selectedItem = useMemo(
    () => items.find((i) => i.id === line.itemId),
    [items, line.itemId]
  );

  const options = useMemo(
    () => (selectedItem ? inputOptions(selectedItem.unit?.id, units, presentations) : []),
    [selectedItem, units, presentations]
  );

  const preview = useMemo(
    () => previewInitialStockLine(line, selectedItem, options),
    [line, selectedItem, options]
  );

  const blank = isBlankInitialStock(line);
  const unitErr = errors.input_unit_id ?? errors.input_presentation_id;

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>
          #{index + 1} · {selectedItem ? selectedItem.name : 'Seleccionar artículo'}
        </Text>
        {!blank && (
          <TouchableOpacity onPress={onRemove} hitSlop={8}>
            <Trash2 size={15} color={colors.danger} />
          </TouchableOpacity>
        )}
      </View>

      <Text style={styles.label}>Artículo de stock *</Text>
      <View style={styles.chipsWrap}>
        {items.map((item) => {
          const active = item.id === line.itemId;
          return (
            <TouchableOpacity
              key={item.id}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => onSelectItem(item)}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]} numberOfLines={1}>
                {item.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      {errors.item_id ? <Text style={styles.errorText}>{errors.item_id}</Text> : null}

      {selectedItem && (
        <>
          <Text style={styles.label}>Unidad o presentación *</Text>
          <View style={styles.chipsWrap}>
            {options.map((opt) => {
              const active = line.inputSource === opt.value;
              return (
                <TouchableOpacity
                  key={opt.value}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => onChange({ inputSource: opt.value })}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {unitErr ? <Text style={styles.errorText}>{unitErr}</Text> : null}

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Cantidad *</Text>
              <TextInput
                style={[styles.input, Boolean(errors.input_quantity) && styles.inputErr]}
                value={line.inputQuantity}
                onChangeText={(inputQuantity) => onChange({ inputQuantity })}
                keyboardType="decimal-pad"
                placeholder="Ej. 10"
                placeholderTextColor={colors.muted}
              />
              {errors.input_quantity ? (
                <Text style={styles.errorText}>{errors.input_quantity}</Text>
              ) : null}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Costo unitario ($) *</Text>
              <TextInput
                style={[styles.input, Boolean(errors.input_unit_price) && styles.inputErr]}
                value={line.unitPrice}
                onChangeText={(unitPrice) => onChange({ unitPrice })}
                keyboardType="decimal-pad"
                placeholder="0 si se desconoce"
                placeholderTextColor={colors.muted}
              />
              {errors.input_unit_price ? (
                <Text style={styles.errorText}>{errors.input_unit_price}</Text>
              ) : null}
            </View>
          </View>

          {preview.convertedQuantity !== null && (
            <View style={styles.previewRow}>
              <Text style={styles.previewText}>
                Ingreso en base:{' '}
                <Text style={styles.previewStrong}>
                  {formatQuantity(preview.convertedQuantity, preview.unitSymbol)}
                </Text>
              </Text>
              {preview.lineAmount !== null && (
                <Text style={styles.previewTotal}>{formatMoney(preview.lineAmount)}</Text>
              )}
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: 12,
    gap: 8,
  },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontFamily: fonts.semibold, fontSize: 13, color: colors.text, flex: 1 },
  label: { fontFamily: fonts.medium, fontSize: 11, color: colors.muted },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primaryBg, borderColor: colors.primary },
  chipText: { fontFamily: fonts.medium, fontSize: 12, color: colors.textSecondary },
  chipTextActive: { fontFamily: fonts.semibold, color: colors.primary },
  row: { flexDirection: 'row', gap: 8 },
  input: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.text,
  },
  inputErr: { borderColor: colors.danger },
  errorText: { fontFamily: fonts.medium, fontSize: 11, color: colors.danger },
  previewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.primaryBg,
    borderRadius: radius.sm,
    padding: 8,
  },
  previewText: { fontFamily: fonts.regular, fontSize: 12, color: colors.textSecondary },
  previewStrong: { fontFamily: fonts.bold, color: colors.primary },
  previewTotal: { fontFamily: fonts.bold, fontSize: 13, color: colors.primary },
});
