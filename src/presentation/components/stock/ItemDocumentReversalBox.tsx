import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { RotateCcw } from 'lucide-react-native';
import { validateReversalReason } from '../../../core/stock/count';
import { ItemDocument } from '../../../core/stock/types';
import { readStockApiErrors, StockApi } from '../../../infrastructure/api/StockApi';
import { colors, fonts, radius } from '../../reader/theme';

interface Props {
  document: ItemDocument;
  onReversed: () => void;
}

const makeKey = () =>
  `rev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export function ItemDocumentReversalBox({ document, onReversed }: Props) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState(makeKey);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setOpen(false);
    setReason('');
    setIdempotencyKey(makeKey());
    setError(null);
  }, [document.id]);

  if (!document.canReverse) {
    if (document.reversalRefusal) {
      return (
        <View style={styles.refusalBox}>
          <Text style={styles.refusalText}>{document.reversalRefusal}</Text>
        </View>
      );
    }
    return null;
  }

  const handleReverse = async () => {
    const validationErr = validateReversalReason(reason);
    if (validationErr) {
      setError(validationErr);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await StockApi.reverseItemDocument(document.id, reason.trim(), idempotencyKey);
      setIdempotencyKey(makeKey());
      onReversed();
    } catch (err) {
      const parsed = readStockApiErrors(err, 'No se pudo anular la operación.');
      setError(parsed.domain ?? parsed.fields.reason ?? 'Error al anular.');
    } finally {
      setSaving(false);
    }
  };

  if (!open) {
    return (
      <TouchableOpacity style={styles.triggerBtn} onPress={() => setOpen(true)}>
        <RotateCcw size={15} color={colors.danger} />
        <Text style={styles.triggerText}>Anular / Revertir operación</Text>
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.box}>
      <Text style={styles.title}>Confirmar anulación de operación</Text>
      <Text style={styles.subtitle}>
        Se generará un contra-movimiento inverso en el Kardex para restituir saldos y costos.
      </Text>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      <TextInput
        style={styles.input}
        value={reason}
        onChangeText={setReason}
        placeholder="Motivo obligatorio de anulación..."
        placeholderTextColor={colors.muted}
        multiline
      />
      <View style={styles.actions}>
        <TouchableOpacity style={styles.cancelBtn} onPress={() => setOpen(false)}>
          <Text style={styles.cancelText}>Cancelar</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.confirmBtn, saving && { opacity: 0.6 }]}
          onPress={handleReverse}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator size="small" color={colors.onPrimary} />
          ) : (
            <Text style={styles.confirmText}>Confirmar anulación</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  refusalBox: { backgroundColor: colors.surfaceMuted, borderRadius: radius.md, padding: 10 },
  refusalText: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  triggerBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 11, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.danger, backgroundColor: colors.dangerBg },
  triggerText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.danger },
  box: { backgroundColor: colors.dangerBg, borderRadius: radius.md, borderWidth: 1, borderColor: colors.danger, padding: 12, gap: 8 },
  title: { fontFamily: fonts.bold, fontSize: 13, color: colors.danger },
  subtitle: { fontFamily: fonts.regular, fontSize: 11, color: colors.textSecondary },
  errorText: { fontFamily: fonts.medium, fontSize: 12, color: colors.danger },
  input: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderSubtle, padding: 10, fontFamily: fonts.regular, fontSize: 13, color: colors.text, minHeight: 54 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
  cancelBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: colors.surface },
  cancelText: { fontFamily: fonts.medium, fontSize: 12, color: colors.textSecondary },
  confirmBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: colors.danger },
  confirmText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.onPrimary },
});
