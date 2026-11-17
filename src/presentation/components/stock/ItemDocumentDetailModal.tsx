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
import { X } from 'lucide-react-native';
import { formatDate, formatMoney, formatQuantity, formatUnitCost } from '../../../core/stock/format';
import { ItemDocument } from '../../../core/stock/types';
import { StockApi } from '../../../infrastructure/api/StockApi';
import { colors, fonts, radius } from '../../reader/theme';
import { ItemDocumentReversalBox } from './ItemDocumentReversalBox';

interface Props {
  visible: boolean;
  document: ItemDocument | null;
  onClose: () => void;
  onReversed: () => void;
}

export function ItemDocumentDetailModal({ visible, document, onClose, onReversed }: Props) {
  const [fullDoc, setFullDoc] = useState<ItemDocument | null>(document);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!visible || !document) {
      setFullDoc(null);
      return;
    }
    setFullDoc(document);
    if (!document.lines) {
      setLoading(true);
      StockApi.getItemDocument(document.id)
        .then(setFullDoc)
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [visible, document]);

  const target = fullDoc ?? document;
  if (!target) return null;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.badgeText}>{target.typeLabel || target.type}</Text>
              <Text style={styles.title}>Operación #{target.number}</Text>
              <Text style={styles.subtitle}>
                Fecha: {formatDate(target.occurredAt)}
                {target.reversedBy ? ` · Anulada por #${target.reversedBy.number}` : ''}
              </Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.body}>
            <View style={styles.metaCard}>
              {target.fiscalDocument && (
                <Text style={styles.metaLine}>
                  <Text style={styles.metaStrong}>Comprobante: </Text>
                  {target.fiscalDocument.label}
                </Text>
              )}
              {target.batch && (
                <Text style={styles.metaLine}>
                  <Text style={styles.metaStrong}>Lote / Rodeo: </Text>
                  {target.batch.name}
                  {target.headsTreated ? ` (${target.headsTreated} cab.)` : ''}
                </Text>
              )}
              {target.warehouse && (
                <Text style={styles.metaLine}>
                  <Text style={styles.metaStrong}>Depósito: </Text>
                  {target.warehouse.name}
                </Text>
              )}
              {target.reason && (
                <Text style={styles.metaLine}>
                  <Text style={styles.metaStrong}>Motivo: </Text>
                  {target.reason}
                </Text>
              )}
              {target.notes && (
                <Text style={styles.metaLine}>
                  <Text style={styles.metaStrong}>Notas: </Text>
                  {target.notes}
                </Text>
              )}
              <Text style={styles.metaTotal}>Costo total: {formatMoney(target.totalCost)}</Text>
            </View>

            {loading ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={styles.loadingText}>Cargando renglones…</Text>
              </View>
            ) : (
              <>
                <Text style={styles.sectionTitle}>
                  Renglones ({target.lines?.length ?? 0})
                </Text>
                {(target.lines ?? []).map((line) => (
                  <View key={line.id} style={styles.lineCard}>
                    <View style={styles.lineTop}>
                      <Text style={styles.lineName}>{line.item.name}</Text>
                      <Text style={styles.lineAmount}>{formatMoney(line.totalCost)}</Text>
                    </View>
                    <Text style={styles.lineSub}>
                      Base: {formatQuantity(line.quantity, line.item.unitSymbol)} · Costo unit.:{' '}
                      {formatUnitCost(line.unitCost)}
                    </Text>
                    {line.inputLabel && (
                      <Text style={styles.lineSub}>
                        Ingresado: {formatQuantity(line.inputQuantity)} {line.inputLabel}
                      </Text>
                    )}
                  </View>
                ))}
              </>
            )}

            <ItemDocumentReversalBox
              document={target}
              onReversed={() => {
                onReversed();
                onClose();
              }}
            />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.background, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, maxHeight: '90%', paddingBottom: 20 },
  header: { flexDirection: 'row', alignItems: 'center', padding: 18, backgroundColor: colors.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
  badgeText: { fontFamily: fonts.bold, fontSize: 11, color: colors.primary, textTransform: 'uppercase' },
  title: { fontFamily: fonts.bold, fontSize: 17, color: colors.text, marginTop: 2 },
  subtitle: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, marginTop: 2 },
  closeBtn: { padding: 6, borderRadius: radius.pill, backgroundColor: colors.surfaceMuted },
  body: { padding: 16, gap: 10 },
  metaCard: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderSubtle, padding: 12, gap: 4 },
  metaLine: { fontFamily: fonts.regular, fontSize: 12, color: colors.textSecondary },
  metaStrong: { fontFamily: fonts.semibold, color: colors.text },
  metaTotal: { fontFamily: fonts.bold, fontSize: 14, color: colors.primary, marginTop: 4 },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 12 },
  loadingText: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  sectionTitle: { fontFamily: fonts.semibold, fontSize: 13, color: colors.text, marginTop: 4 },
  lineCard: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderSubtle, padding: 12, gap: 4 },
  lineTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  lineName: { fontFamily: fonts.semibold, fontSize: 13, color: colors.text, flex: 1 },
  lineAmount: { fontFamily: fonts.bold, fontSize: 13, color: colors.text },
  lineSub: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted },
});
