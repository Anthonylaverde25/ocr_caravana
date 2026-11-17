import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Check, Plus, X } from 'lucide-react-native';
import {
  buildInitialStockPayload,
  emptyInitialStockLine,
  validateInitialStockDraft,
} from '../../../core/stock/initialStock';
import {
  InitialStockLine,
  ItemPresentation,
  StockItem,
  UnitOfMeasure,
} from '../../../core/stock/types';
import { readStockApiErrors, StockApi } from '../../../infrastructure/api/StockApi';
import { colors, fonts, radius } from '../../reader/theme';
import { InitialStockLineCard } from './InitialStockLineCard';

interface Props {
  visible: boolean;
  items: StockItem[];
  units: UnitOfMeasure[];
  onClose: () => void;
  onSuccess: () => void;
}

const makeKey = () =>
  `init-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export function InitialStockModal({ visible, items, units, onClose, onSuccess }: Props) {
  const stockedItems = items.filter((i) => i.isActive && i.behavior === 'STOCKED_ARTICLE');
  const [occurredAt, setOccurredAt] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState<InitialStockLine[]>([emptyInitialStockLine()]);
  const [presentationsByItem, setPresentationsByItem] = useState<Record<number, ItemPresentation[]>>({});
  const [headerErrors, setHeaderErrors] = useState<Record<string, string>>({});
  const [cellErrors, setCellErrors] = useState<Record<string, Record<string, string>>>({});
  const [domainError, setDomainError] = useState<string | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState(makeKey);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setOccurredAt(new Date().toISOString().slice(0, 10));
    setNotes('');
    setLines([emptyInitialStockLine()]);
    setHeaderErrors({});
    setCellErrors({});
    setDomainError(null);
    setIdempotencyKey(makeKey());
  }, [visible]);

  const handleSelectItem = (lineKey: string, item: StockItem) => {
    setLines((prev) =>
      prev.map((l) =>
        l.key === lineKey
          ? { ...l, itemId: item.id, inputSource: item.unit ? `u:${item.unit.id}` : '' }
          : l
      )
    );
    if (!presentationsByItem[item.id]) {
      StockApi.getItemDetail(item.id)
        .then((detail) =>
          setPresentationsByItem((prev) => ({ ...prev, [item.id]: detail.presentations }))
        )
        .catch(() => {});
    }
  };

  const handleSave = async () => {
    const check = validateInitialStockDraft(occurredAt, lines);
    setHeaderErrors(check.headerErrors);
    setCellErrors(check.cellErrors);
    setDomainError(check.domainError);
    if (!check.valid) return;

    setSaving(true);
    try {
      const { payload } = buildInitialStockPayload(lines, occurredAt, notes, idempotencyKey);
      await StockApi.registerInitialStock(payload);
      setIdempotencyKey(makeKey());
      onSuccess();
      onClose();
    } catch (err) {
      const parsed = readStockApiErrors(err, 'No se pudo registrar el stock inicial.');
      setDomainError(parsed.domain);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Carga de stock inicial</Text>
              <Text style={styles.subtitle}>
                Registrá existencias de arranque y su costo unitario inicial.
              </Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.body}>
            {domainError ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{domainError}</Text>
              </View>
            ) : null}

            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Fecha *</Text>
                <TextInput
                  style={styles.input}
                  value={occurredAt}
                  onChangeText={setOccurredAt}
                  placeholder="AAAA-MM-DD"
                  placeholderTextColor={colors.muted}
                />
                {headerErrors.occurred_at ? (
                  <Text style={styles.fieldErr}>{headerErrors.occurred_at}</Text>
                ) : null}
              </View>
              <View style={{ flex: 1.4 }}>
                <Text style={styles.label}>Notas / Observaciones</Text>
                <TextInput
                  style={styles.input}
                  value={notes}
                  onChangeText={setNotes}
                  placeholder="Inventario inicial..."
                  placeholderTextColor={colors.muted}
                />
              </View>
            </View>

            {lines.map((line, index) => (
              <InitialStockLineCard
                key={line.key}
                index={index}
                line={line}
                items={stockedItems}
                units={units}
                presentations={line.itemId ? presentationsByItem[line.itemId] ?? [] : []}
                errors={cellErrors[line.key] ?? {}}
                onSelectItem={(item) => handleSelectItem(line.key, item)}
                onChange={(patch) =>
                  setLines((prev) =>
                    prev.map((l) => (l.key === line.key ? { ...l, ...patch } : l))
                  )
                }
                onRemove={() =>
                  setLines((prev) =>
                    prev.length > 1 ? prev.filter((l) => l.key !== line.key) : [emptyInitialStockLine()]
                  )
                }
              />
            ))}

            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => setLines((prev) => [...prev, emptyInitialStockLine()])}
            >
              <Plus size={15} color={colors.primary} />
              <Text style={styles.addBtnText}>Agregar otro artículo</Text>
            </TouchableOpacity>
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity
              style={[styles.submitBtn, saving && { opacity: 0.6 }]}
              onPress={handleSave}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator size="small" color={colors.onPrimary} />
              ) : (
                <>
                  <Check size={16} color={colors.onPrimary} />
                  <Text style={styles.submitText}>Confirmar stock inicial</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.background, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, maxHeight: '92%', paddingBottom: 20 },
  header: { flexDirection: 'row', alignItems: 'center', padding: 18, backgroundColor: colors.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
  title: { fontFamily: fonts.bold, fontSize: 17, color: colors.text },
  subtitle: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, marginTop: 2 },
  closeBtn: { padding: 6, borderRadius: radius.pill, backgroundColor: colors.surfaceMuted },
  body: { padding: 16, gap: 12 },
  errorBox: { backgroundColor: colors.dangerBg, borderRadius: radius.md, padding: 10 },
  errorText: { fontFamily: fonts.medium, fontSize: 12, color: colors.danger },
  row: { flexDirection: 'row', gap: 8 },
  label: { fontFamily: fonts.medium, fontSize: 11, color: colors.muted, marginBottom: 4 },
  input: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderSubtle, borderRadius: radius.md, paddingHorizontal: 10, paddingVertical: 9, fontFamily: fonts.regular, fontSize: 13, color: colors.text },
  fieldErr: { fontFamily: fonts.medium, fontSize: 11, color: colors.danger, marginTop: 2 },
  addBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 11, borderRadius: radius.md, borderWidth: 1, borderColor: colors.primary, backgroundColor: colors.primaryBg },
  addBtnText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.primary },
  footer: { paddingHorizontal: 16, paddingTop: 10 },
  submitBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.primary, paddingVertical: 13, borderRadius: radius.pill },
  submitText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.onPrimary },
});
