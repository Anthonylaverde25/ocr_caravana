import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Check, Plus, X } from 'lucide-react-native';
import { effectiveBatchHeads } from '../../../core/batches/ownBatches';
import { OwnBatch } from '../../../core/batches/types';
import {
  buildConsumptionPayload,
  emptyConsumptionLine,
  validateConsumptionDraft,
} from '../../../core/stock/consumption';
import {
  ConsumptionHeader,
  ConsumptionLine,
  ItemPresentation,
  StockItem,
  UnitOfMeasure,
} from '../../../core/stock/types';
import { BatchApi } from '../../../infrastructure/api/BatchApi';
import { readStockApiErrors, StockApi } from '../../../infrastructure/api/StockApi';
import { colors, fonts, radius } from '../../reader/theme';
import { ConsumptionHeaderCard } from './ConsumptionHeaderCard';
import { ConsumptionLineCard } from './ConsumptionLineCard';

interface Props {
  visible: boolean;
  batch?: OwnBatch | null;
  initialItem?: StockItem | null;
  items?: StockItem[];
  units?: UnitOfMeasure[];
  batches?: OwnBatch[];
  onClose: () => void;
  onSuccess: () => void;
}

const makeKey = () =>
  `cons-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export function RegisterConsumptionModal({
  visible,
  batch = null,
  initialItem = null,
  items: propItems,
  units: propUnits,
  batches: propBatches,
  onClose,
  onSuccess,
}: Props) {
  const [items, setItems] = useState<StockItem[]>(propItems ?? []);
  const [units, setUnits] = useState<UnitOfMeasure[]>(propUnits ?? []);
  const [batches, setBatches] = useState<OwnBatch[]>(propBatches ?? []);
  const [presentationsByItem, setPresentationsByItem] = useState<Record<number, ItemPresentation[]>>({});

  const [header, setHeader] = useState<ConsumptionHeader>({
    batchId: null,
    batchName: null,
    heads: '',
    occurredAt: new Date().toISOString().slice(0, 10),
    notes: '',
  });
  const [lines, setLines] = useState<ConsumptionLine[]>([emptyConsumptionLine()]);
  const [headerErrors, setHeaderErrors] = useState<Record<string, string>>({});
  const [cellErrors, setCellErrors] = useState<Record<string, Record<string, string>>>({});
  const [domainError, setDomainError] = useState<string | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState(makeKey);
  const [saving, setSaving] = useState(false);

  const loadPresentations = (itemId: number) => {
    if (presentationsByItem[itemId]) return;
    StockApi.getItemDetail(itemId)
      .then((d) => setPresentationsByItem((prev) => ({ ...prev, [itemId]: d.presentations })))
      .catch(() => {});
  };

  useEffect(() => {
    if (!visible) return;
    const heads = batch ? effectiveBatchHeads(batch) : 0;
    setHeader({
      batchId: batch ? batch.id : null,
      batchName: batch ? batch.name : null,
      heads: heads > 0 ? String(heads) : '',
      occurredAt: new Date().toISOString().slice(0, 10),
      notes: '',
    });

    const firstLine = emptyConsumptionLine();
    if (initialItem) {
      firstLine.itemId = initialItem.id;
      firstLine.inputSource = initialItem.unit ? `u:${initialItem.unit.id}` : '';
      loadPresentations(initialItem.id);
    }
    setLines([firstLine]);
    setHeaderErrors({});
    setCellErrors({});
    setDomainError(null);
    setIdempotencyKey(makeKey());

    if (!propItems || propItems.length === 0) {
      StockApi.listStockedItems()
        .then((res) => setItems(res.items))
        .catch(() => {});
    } else {
      setItems(propItems.filter((i) => i.isActive && i.behavior === 'STOCKED_ARTICLE'));
    }
    if (!propUnits || propUnits.length === 0) {
      StockApi.listUnits()
        .then(setUnits)
        .catch(() => {});
    } else {
      setUnits(propUnits);
    }
    if (!propBatches || propBatches.length === 0) {
      BatchApi.listOwn()
        .then((res) => setBatches(res.batches))
        .catch(() => {});
    } else {
      setBatches(propBatches);
    }
  }, [visible, batch, initialItem]);

  const handleLineChange = (key: string, patch: Partial<ConsumptionLine>) => {
    if (patch.itemId) loadPresentations(patch.itemId);
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  };

  const handleSave = async () => {
    const check = validateConsumptionDraft(header, lines);
    setHeaderErrors(check.headerErrors);
    setCellErrors(check.cellErrors);
    setDomainError(check.domainError);
    if (!check.valid) return;

    setSaving(true);
    try {
      const { payload } = buildConsumptionPayload(header, lines, idempotencyKey);
      await StockApi.registerConsumption(payload);
      setIdempotencyKey(makeKey());
      onSuccess();
      onClose();
    } catch (err) {
      const parsed = readStockApiErrors(err, 'No se pudo registrar el consumo.');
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
              <Text style={styles.title}>Registrar consumo de stock</Text>
              <Text style={styles.subtitle}>
                Descontá insumos aplicados a un lote o de uso general.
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

            <ConsumptionHeaderCard
              header={header}
              batches={batches}
              fixedBatch={Boolean(batch)}
              errors={headerErrors}
              onChange={(patch) => setHeader((prev) => ({ ...prev, ...patch }))}
            />

            {lines.map((line, index) => (
              <ConsumptionLineCard
                key={line.key}
                index={index}
                line={line}
                items={items}
                units={units}
                presentations={line.itemId ? presentationsByItem[line.itemId] ?? [] : []}
                errors={cellErrors[line.key] ?? {}}
                onChange={(patch) => handleLineChange(line.key, patch)}
                onRemove={() =>
                  setLines((prev) =>
                    prev.length > 1 ? prev.filter((l) => l.key !== line.key) : [emptyConsumptionLine()]
                  )
                }
              />
            ))}

            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => setLines((prev) => [...prev, emptyConsumptionLine()])}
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
                  <Text style={styles.submitText}>Confirmar consumo</Text>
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
  addBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 11, borderRadius: radius.md, borderWidth: 1, borderColor: colors.primary, backgroundColor: colors.primaryBg },
  addBtnText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.primary },
  footer: { paddingHorizontal: 16, paddingTop: 10 },
  submitBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.primary, paddingVertical: 13, borderRadius: radius.pill },
  submitText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.onPrimary },
});
