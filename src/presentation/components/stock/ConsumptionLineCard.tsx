import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { AlertTriangle, ChevronDown, Package, Trash2 } from 'lucide-react-native';
import { isBlankConsumption } from '../../../core/stock/consumption';
import { inputOptions, previewConsumptionLine } from '../../../core/stock/conversion';
import { formatMoney, formatQuantity } from '../../../core/stock/format';
import {
  ConsumptionLine,
  ItemPresentation,
  StockItem,
  UnitOfMeasure,
} from '../../../core/stock/types';
import { colors, fonts, radius } from '../../reader/theme';
import { ConsumptionLinePickersModal } from './ConsumptionLinePickersModal';

interface ConsumptionLineCardProps {
  index: number;
  line: ConsumptionLine;
  items: StockItem[];
  units: UnitOfMeasure[];
  presentations: ItemPresentation[];
  errors: Record<string, string>;
  onChange: (patch: Partial<ConsumptionLine>) => void;
  onRemove: () => void;
}

export function ConsumptionLineCard({
  index,
  line,
  items,
  units,
  presentations,
  errors,
  onChange,
  onRemove,
}: ConsumptionLineCardProps) {
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [unitModalOpen, setUnitModalOpen] = useState(false);

  const selectedItem = useMemo(
    () => items.find((i) => i.id === line.itemId),
    [items, line.itemId]
  );

  const options = useMemo(
    () => (selectedItem ? inputOptions(selectedItem.unit?.id, units, presentations) : []),
    [selectedItem, units, presentations]
  );

  const selectedOption = useMemo(
    () => options.find((o) => o.value === line.inputSource),
    [options, line.inputSource]
  );

  const preview = useMemo(
    () => previewConsumptionLine(line.inputQuantity, line.inputSource, selectedItem, options),
    [line.inputQuantity, line.inputSource, selectedItem, options]
  );

  const unitError = errors.input_unit_id ?? errors.input_presentation_id;
  const blank = isBlankConsumption(line);

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.indexBadge}>
          <Text style={styles.indexText}>#{index + 1}</Text>
        </View>
        <Text style={styles.rowTitle}>
          {selectedItem ? selectedItem.name : 'Renglón de artículo'}
        </Text>
        {!blank && (
          <TouchableOpacity onPress={onRemove} hitSlop={8} style={styles.removeBtn}>
            <Trash2 size={15} color={colors.danger} />
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.fieldWrap}>
        <TouchableOpacity
          style={[styles.pickerBtn, Boolean(errors.item_id) && styles.inputError]}
          onPress={() => setItemModalOpen(true)}
          activeOpacity={0.75}
        >
          <Package size={15} color={selectedItem ? colors.primary : colors.muted} />
          <View style={{ flex: 1 }}>
            <Text style={selectedItem ? styles.pickerText : styles.pickerPlaceholder} numberOfLines={1}>
              {selectedItem ? `${selectedItem.name} (${selectedItem.code})` : 'Buscar artículo con stock…'}
            </Text>
            {selectedItem?.stock && (
              <Text style={styles.stockSubtext}>
                Saldo en almacén: {formatQuantity(selectedItem.stock.quantity, selectedItem.unit?.symbol)}
              </Text>
            )}
          </View>
          <ChevronDown size={16} color={colors.muted} />
        </TouchableOpacity>
        {errors.item_id ? <Text style={styles.errorText}>{errors.item_id}</Text> : null}
      </View>

      <View style={styles.twoColRow}>
        <View style={styles.qtyCol}>
          <Text style={styles.fieldLabel}>Cantidad</Text>
          <TextInput
            style={[styles.input, Boolean(errors.input_quantity) && styles.inputError]}
            value={line.inputQuantity}
            keyboardType="decimal-pad"
            placeholder="0"
            placeholderTextColor={colors.subtle}
            onChangeText={(val) => onChange({ inputQuantity: val })}
          />
          {errors.input_quantity ? <Text style={styles.errorText}>{errors.input_quantity}</Text> : null}
        </View>

        <View style={styles.unitCol}>
          <Text style={styles.fieldLabel}>Unidad o presentación</Text>
          <TouchableOpacity
            style={[
              styles.pickerBtn,
              !selectedItem && styles.disabledBtn,
              Boolean(unitError) && styles.inputError,
            ]}
            disabled={!selectedItem}
            onPress={() => setUnitModalOpen(true)}
            activeOpacity={0.75}
          >
            <Text style={selectedOption ? styles.pickerText : styles.pickerPlaceholder} numberOfLines={1}>
              {selectedOption ? selectedOption.label : 'Elegí unidad…'}
            </Text>
            <ChevronDown size={16} color={colors.muted} />
          </TouchableOpacity>
          {unitError ? <Text style={styles.errorText}>{unitError}</Text> : null}
        </View>
      </View>

      {(preview.quantity !== null || preview.estimate !== null || preview.pendingUnits !== null) && (
        <View style={styles.previewStrip}>
          <View style={styles.previewCol}>
            <Text style={styles.previewLabel}>Equivale a</Text>
            <Text style={styles.previewValue}>
              {preview.quantity !== null ? formatQuantity(preview.quantity, preview.unitSymbol) : '—'}
            </Text>
          </View>

          <View style={[styles.previewCol, { alignItems: 'flex-end' }]}>
            <Text style={styles.previewLabel}>Costo estimado</Text>
            <Text style={styles.previewCost}>
              {preview.estimate !== null ? formatMoney(preview.estimate) : 'Sin costo prom.'}
            </Text>
            {preview.pendingUnits !== null && (
              <Text style={styles.pendingCostText}>
                + {formatQuantity(preview.pendingUnits, preview.unitSymbol)} sin costo
              </Text>
            )}
          </View>
        </View>
      )}

      {preview.warning && (
        <View style={styles.warningBox}>
          <AlertTriangle size={14} color={colors.warningText} />
          <Text style={styles.warningText}>{preview.warning}</Text>
        </View>
      )}

      <ConsumptionLinePickersModal
        itemModalOpen={itemModalOpen}
        onCloseItemModal={() => setItemModalOpen(false)}
        unitModalOpen={unitModalOpen}
        onCloseUnitModal={() => setUnitModalOpen(false)}
        items={items}
        selectedItem={selectedItem}
        selectedSource={line.inputSource}
        options={options}
        onPickItem={(item) =>
          onChange({
            itemId: item.id,
            inputSource: item.unit ? `u:${item.unit.id}` : '',
          })
        }
        onPickSource={(inputSource) => onChange({ inputSource })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 14, gap: 10, borderWidth: 1, borderColor: colors.borderSubtle },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  indexBadge: { backgroundColor: colors.primaryBg, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.sm },
  indexText: { fontFamily: fonts.bold, fontSize: 12, color: colors.primary },
  rowTitle: { flex: 1, fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
  removeBtn: { padding: 6, borderRadius: radius.sm, backgroundColor: colors.dangerBg },
  fieldWrap: { gap: 4 },
  fieldLabel: { fontFamily: fonts.medium, fontSize: 12, color: colors.textSecondary },
  pickerBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.surfaceMuted, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10 },
  disabledBtn: { opacity: 0.5 },
  pickerText: { fontFamily: fonts.medium, fontSize: 13, color: colors.text },
  pickerPlaceholder: { fontFamily: fonts.regular, fontSize: 13, color: colors.subtle, flex: 1 },
  stockSubtext: { fontFamily: fonts.regular, fontSize: 11, color: colors.primary, marginTop: 2 },
  twoColRow: { flexDirection: 'row', gap: 10 },
  qtyCol: { width: 110, gap: 4 },
  unitCol: { flex: 1, gap: 4 },
  input: { backgroundColor: colors.surfaceMuted, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10, fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
  inputError: { borderColor: colors.danger, borderWidth: 1.5 },
  errorText: { fontFamily: fonts.medium, fontSize: 11, color: colors.danger },
  previewStrip: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.surfaceMuted, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 8 },
  previewCol: { gap: 1 },
  previewLabel: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted },
  previewValue: { fontFamily: fonts.semibold, fontSize: 13, color: colors.text },
  previewCost: { fontFamily: fonts.bold, fontSize: 14, color: colors.primary },
  pendingCostText: { fontFamily: fonts.semibold, fontSize: 11, color: colors.warningText },
  warningBox: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, backgroundColor: colors.warningBg, padding: 8, borderRadius: radius.sm },
  warningText: { flex: 1, fontFamily: fonts.medium, fontSize: 11, color: colors.warningText, lineHeight: 16 },
});
