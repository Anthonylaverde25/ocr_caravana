import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { ClipboardCheck, X } from 'lucide-react-native';
import { inputOptions } from '../../../core/stock/conversion';
import {
  buildStockCountPayload,
  previewStockCount,
  validateStockCountDraft,
} from '../../../core/stock/count';
import {
  ItemPresentation,
  StockCountDraft,
  StockItem,
  UnitOfMeasure,
} from '../../../core/stock/types';
import { readStockApiErrors, StockApi } from '../../../infrastructure/api/StockApi';
import { colors, fonts, radius } from '../../reader/theme';
import { StockCountFormBody } from './StockCountFormBody';

interface Props {
  visible: boolean;
  items: StockItem[];
  units: UnitOfMeasure[];
  initialItem?: StockItem | null;
  onClose: () => void;
  onSuccess: () => void;
}

const makeKey = () =>
  `count-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export function RegisterStockCountModal({
  visible,
  items,
  units,
  initialItem,
  onClose,
  onSuccess,
}: Props) {
  const stockedItems = useMemo(
    () => items.filter((item) => item.isActive && item.behavior === 'STOCKED_ARTICLE'),
    [items]
  );
  const [draft, setDraft] = useState<StockCountDraft>({
    itemId: null,
    countedQuantity: '',
    inputSource: '',
    occurredAt: new Date().toISOString().slice(0, 10),
    reason: '',
  });
  const [presentations, setPresentations] = useState<ItemPresentation[]>([]);
  const [systemSeen, setSystemSeen] = useState<string>('0');
  const [staleConflict, setStaleConflict] = useState<{
    oldQuantity: string;
    newQuantity: string;
  } | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState(makeKey);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [domainError, setDomainError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const selectItem = (item: StockItem | null) => {
    setDraft((prev) => ({
      ...prev,
      itemId: item?.id ?? null,
      countedQuantity: item?.stock?.quantity ?? '',
      inputSource: item?.unit ? `u:${item.unit.id}` : '',
    }));
    setSystemSeen(item?.stock?.quantity ?? '0');
    setStaleConflict(null);
    setErrors({});
    setDomainError(null);
    if (item) {
      StockApi.getItemDetail(item.id)
        .then((d) => setPresentations(d.presentations))
        .catch(() => setPresentations([]));
    } else {
      setPresentations([]);
    }
  };

  useEffect(() => {
    if (!visible) return;
    const first =
      (initialItem && stockedItems.find((i) => i.id === initialItem.id)) ??
      stockedItems[0] ??
      null;
    setDraft({
      itemId: first?.id ?? null,
      countedQuantity: first?.stock?.quantity ?? '',
      inputSource: first?.unit ? `u:${first.unit.id}` : '',
      occurredAt: new Date().toISOString().slice(0, 10),
      reason: '',
    });
    setSystemSeen(first?.stock?.quantity ?? '0');
    setStaleConflict(null);
    setErrors({});
    setDomainError(null);
    setIdempotencyKey(makeKey());
    if (first) {
      StockApi.getItemDetail(first.id)
        .then((d) => setPresentations(d.presentations))
        .catch(() => setPresentations([]));
    }
  }, [visible, initialItem]);

  const selectedItem = useMemo(
    () => stockedItems.find((i) => i.id === draft.itemId),
    [stockedItems, draft.itemId]
  );

  const options = useMemo(
    () => (selectedItem ? inputOptions(selectedItem.unit?.id, units, presentations) : []),
    [selectedItem, units, presentations]
  );

  const preview = useMemo(
    () => previewStockCount(draft, selectedItem, units, presentations, systemSeen),
    [draft, selectedItem, units, presentations, systemSeen]
  );

  const handleSave = async () => {
    const check = validateStockCountDraft(
      draft,
      new Date().toISOString().slice(0, 10),
      preview.hasDiscrepancy
    );
    setErrors(check.errors);
    setDomainError(null);
    if (!check.valid) return;

    setSaving(true);
    try {
      const payload = buildStockCountPayload(draft, systemSeen, idempotencyKey);
      await StockApi.registerStockCount(payload);
      setIdempotencyKey(makeKey());
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const resp = (
        err as { response?: { status?: number; data?: { current_quantity?: string | number } } }
      )?.response;
      if (resp?.status === 409 && resp.data?.current_quantity !== undefined) {
        const fresh = String(resp.data.current_quantity);
        setStaleConflict({ oldQuantity: systemSeen, newQuantity: fresh });
        setSystemSeen(fresh);
        setIdempotencyKey(makeKey());
        return;
      }
      const parsed = readStockApiErrors(err, 'No se pudo registrar el recuento físico.');
      setErrors(parsed.fields);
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
              <Text style={styles.title}>Recuento físico de stock</Text>
              <Text style={styles.subtitle}>
                Compará lo contado en depósito con el saldo del sistema.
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

            <StockCountFormBody
              items={stockedItems}
              selectedItem={selectedItem}
              draft={draft}
              options={options}
              preview={preview}
              errors={errors}
              staleConflict={staleConflict}
              onSelectItem={selectItem}
              onChangeDraft={(patch) => setDraft((prev) => ({ ...prev, ...patch }))}
            />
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
                  <ClipboardCheck size={16} color={colors.onPrimary} />
                  <Text style={styles.submitText}>
                    {staleConflict ? 'Confirmar con nuevo saldo' : 'Confirmar recuento'}
                  </Text>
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
  body: { padding: 16, gap: 10 },
  errorBox: { backgroundColor: colors.dangerBg, borderRadius: radius.md, padding: 10 },
  errorText: { fontFamily: fonts.medium, fontSize: 12, color: colors.danger },
  footer: { paddingHorizontal: 16, paddingTop: 10 },
  submitBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.primary, paddingVertical: 13, borderRadius: radius.pill },
  submitText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.onPrimary },
});
