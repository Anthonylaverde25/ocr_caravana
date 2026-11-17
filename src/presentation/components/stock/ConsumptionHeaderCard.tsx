import React, { useState } from 'react';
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
import { AlertTriangle, Boxes, Calendar, ChevronDown, Lock, Users, X } from 'lucide-react-native';
import { effectiveBatchHeads } from '../../../core/batches/ownBatches';
import { OwnBatch } from '../../../core/batches/types';
import { ConsumptionHeader } from '../../../core/stock/types';
import { colors, common, fonts, radius } from '../../reader/theme';

interface ConsumptionHeaderCardProps {
  header: ConsumptionHeader;
  batches: OwnBatch[];
  fixedBatch: boolean;
  errors: Record<string, string>;
  onChange: (patch: Partial<ConsumptionHeader>) => void;
}

export function ConsumptionHeaderCard({
  header,
  batches,
  fixedBatch,
  errors,
  onChange,
}: ConsumptionHeaderCardProps) {
  const [pickerOpen, setPickerOpen] = useState(false);

  const selectedBatch = batches.find((b) => b.id === header.batchId) ?? null;
  const batchHeads = selectedBatch ? effectiveBatchHeads(selectedBatch) : null;
  const declared = Number(header.heads) || 0;

  const handlePickBatch = (batch: OwnBatch | null) => {
    if (!batch) {
      onChange({ batchId: null, batchName: null, heads: '' });
    } else {
      const heads = effectiveBatchHeads(batch);
      onChange({
        batchId: batch.id,
        batchName: batch.name,
        heads: heads > 0 ? String(heads) : '',
      });
    }
    setPickerOpen(false);
  };

  return (
    <View style={styles.card}>
      {/* Batch Selector */}
      <View style={styles.fieldGroup}>
        <View style={styles.labelRow}>
          <Boxes size={14} color={colors.primary} />
          <Text style={styles.label}>Lote que recibe el consumo</Text>
          {fixedBatch && (
            <View style={styles.lockedBadge}>
              <Lock size={11} color={colors.primary} />
              <Text style={styles.lockedBadgeText}>Fijo desde lote</Text>
            </View>
          )}
        </View>

        <View style={styles.batchButtonRow}>
          <TouchableOpacity
            style={[
              styles.batchButton,
              fixedBatch && styles.batchButtonLocked,
              Boolean(errors.batch_id) && styles.inputError,
            ]}
            disabled={fixedBatch}
            onPress={() => setPickerOpen(true)}
            activeOpacity={0.75}
          >
            <Text style={header.batchId ? styles.batchButtonText : styles.batchPlaceholder} numberOfLines={1}>
              {header.batchId
                ? `${header.batchName ?? 'Lote seleccionado'}${batchHeads !== null ? ` · ${batchHeads} cab.` : ''}`
                : 'Sin lote (uso general)'}
            </Text>
            {!fixedBatch && <ChevronDown size={18} color={colors.muted} />}
          </TouchableOpacity>

          {header.batchId && !fixedBatch && (
            <TouchableOpacity
              style={styles.clearBatchBtn}
              onPress={() => handlePickBatch(null)}
              activeOpacity={0.7}
            >
              <Text style={styles.clearBatchText}>Quitar</Text>
            </TouchableOpacity>
          )}
        </View>

        {errors.batch_id ? <Text style={styles.errorText}>{errors.batch_id}</Text> : null}
      </View>

      {/* Heads & Date Row */}
      <View style={styles.twoColRow}>
        <View style={styles.col}>
          <View style={styles.labelRow}>
            <Users size={13} color={colors.muted} />
            <Text style={styles.label}>Cabezas tratadas</Text>
          </View>
          <TextInput
            style={[
              styles.input,
              !header.batchId && styles.inputDisabled,
              Boolean(errors.heads_treated) && styles.inputError,
            ]}
            value={header.heads}
            editable={Boolean(header.batchId)}
            keyboardType="number-pad"
            placeholder={header.batchId ? 'Ej. 50' : 'Sin lote'}
            placeholderTextColor={colors.subtle}
            onChangeText={(val) => onChange({ heads: val.replace(/\D/g, '') })}
          />
          {errors.heads_treated ? <Text style={styles.errorText}>{errors.heads_treated}</Text> : null}
        </View>

        <View style={styles.col}>
          <View style={styles.labelRow}>
            <Calendar size={13} color={colors.muted} />
            <Text style={styles.label}>Fecha</Text>
          </View>
          <TextInput
            style={[styles.input, Boolean(errors.occurred_at) && styles.inputError]}
            value={header.occurredAt}
            placeholder="AAAA-MM-DD"
            placeholderTextColor={colors.subtle}
            onChangeText={(val) => onChange({ occurredAt: val })}
          />
          {errors.occurred_at ? <Text style={styles.errorText}>{errors.occurred_at}</Text> : null}
        </View>
      </View>

      {/* Non-blocking warning when declared heads differ from batch heads (DS9) */}
      {header.batchId && batchHeads !== null && declared > 0 && declared !== batchHeads && (
        <View style={styles.warningBox}>
          <AlertTriangle size={15} color={colors.warningText} />
          <Text style={styles.warningText}>
            {declared} de {batchHeads} cabezas del lote. Se registra igual: las cabezas son las que recibieron el consumo.
          </Text>
        </View>
      )}

      {/* Optional Notes */}
      <View style={styles.fieldGroup}>
        <Text style={styles.label}>Notas / Observaciones (opcional)</Text>
        <TextInput
          style={styles.input}
          value={header.notes}
          placeholder="Ej. Vacunación aftosa en manga norte"
          placeholderTextColor={colors.subtle}
          onChangeText={(val) => onChange({ notes: val })}
        />
      </View>

      {/* Batch Picker Modal */}
      <Modal
        visible={pickerOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setPickerOpen(false)}
      >
        <View style={[common.screen, { paddingTop: 14 }]}>
          <View style={styles.modalHeader}>
            <View style={{ flex: 1 }}>
              <Text style={common.title}>Elegí el lote</Text>
              <Text style={common.muted}>Lotes propios activos que admiten consumo</Text>
            </View>
            <Pressable onPress={() => setPickerOpen(false)} style={styles.closeBtn}>
              <X size={18} color={colors.text} />
            </Pressable>
          </View>

          <FlatList
            data={[null, ...batches]}
            keyExtractor={(item) => (item ? String(item.id) : 'general')}
            contentContainerStyle={styles.modalList}
            renderItem={({ item }) => {
              const isSelected = item ? item.id === header.batchId : header.batchId === null;
              const heads = item ? effectiveBatchHeads(item) : 0;
              return (
                <TouchableOpacity
                  style={[styles.optionCard, isSelected && styles.optionCardActive]}
                  onPress={() => handlePickBatch(item)}
                >
                  <Text style={styles.optionTitle}>
                    {item ? item.name : 'Sin lote (uso general del establecimiento)'}
                  </Text>
                  <Text style={styles.optionMeta}>
                    {item
                      ? `${item.activity_name ?? 'Sin actividad'} · ${heads} cabezas${item.batch_type_name ? ` · ${item.batch_type_name}` : ''}`
                      : 'El consumo se descuenta del almacén sin imputarse a una tropa en particular'}
                  </Text>
                </TouchableOpacity>
              );
            }}
          />
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 14, gap: 12, borderWidth: 1, borderColor: colors.borderSubtle },
  fieldGroup: { gap: 5 },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  label: { fontFamily: fonts.medium, fontSize: 12, color: colors.textSecondary, flex: 1 },
  lockedBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.primaryBg, paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill },
  lockedBadgeText: { fontFamily: fonts.semibold, fontSize: 11, color: colors.primary },
  batchButtonRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  batchButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.surfaceMuted, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 11 },
  batchButtonLocked: { backgroundColor: colors.primaryBg, borderColor: colors.emeraldBorder },
  batchButtonText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text, flex: 1 },
  batchPlaceholder: { fontFamily: fonts.medium, fontSize: 14, color: colors.textSecondary, flex: 1 },
  clearBatchBtn: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: radius.sm, backgroundColor: colors.surfaceMuted },
  clearBatchText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.primary },
  twoColRow: { flexDirection: 'row', gap: 10 },
  col: { flex: 1, gap: 5 },
  input: { backgroundColor: colors.surfaceMuted, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10, fontFamily: fonts.regular, fontSize: 14, color: colors.text },
  inputDisabled: { opacity: 0.5 },
  inputError: { borderColor: colors.danger, borderWidth: 1.5 },
  errorText: { fontFamily: fonts.medium, fontSize: 11, color: colors.danger },
  warningBox: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: colors.warningBg, padding: 10, borderRadius: radius.md },
  warningText: { flex: 1, fontFamily: fonts.medium, fontSize: 12, color: colors.warningText, lineHeight: 17 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
  closeBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderSubtle },
  modalList: { padding: 16, gap: 10 },
  optionCard: { backgroundColor: colors.surface, borderRadius: radius.md, padding: 14, gap: 4, borderWidth: 1, borderColor: colors.borderSubtle },
  optionCardActive: { borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.primaryBg },
  optionTitle: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  optionMeta: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
});
