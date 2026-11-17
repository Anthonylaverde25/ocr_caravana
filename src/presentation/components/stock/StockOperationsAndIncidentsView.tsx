import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { CheckCircle2, FileText } from 'lucide-react-native';
import { ITEM_DOCUMENT_TYPE_FILTERS } from '../../../core/stock/catalog';
import { formatDate, formatMoney } from '../../../core/stock/format';
import { ItemDocument, ItemDocumentType, StockIncident } from '../../../core/stock/types';
import { StockApi } from '../../../infrastructure/api/StockApi';
import { colors, fonts, radius } from '../../reader/theme';

interface Props {
  mode: 'operations' | 'incidents';
  documents: ItemDocument[];
  incidents: StockIncident[];
  onSelectDocument: (doc: ItemDocument) => void;
  onIncidentResolved: () => void;
}

export function StockOperationsAndIncidentsView({
  mode,
  documents,
  incidents,
  onSelectDocument,
  onIncidentResolved,
}: Props) {
  const [typeFilter, setTypeFilter] = useState<'ALL' | ItemDocumentType>('ALL');
  const [resolvingId, setResolvingId] = useState<number | null>(null);
  const [resolutionText, setResolutionText] = useState('');
  const [savingResolution, setSavingResolution] = useState(false);

  const filteredDocs = useMemo(
    () =>
      typeFilter === 'ALL' ? documents : documents.filter((doc) => doc.type === typeFilter),
    [documents, typeFilter]
  );

  const handleResolve = async (incidentId: number) => {
    if (!resolutionText.trim()) return;
    setSavingResolution(true);
    try {
      await StockApi.resolveStockIncident(incidentId, resolutionText.trim());
      setResolvingId(null);
      setResolutionText('');
      onIncidentResolved();
    } catch {
      // Keep open if rejected
    } finally {
      setSavingResolution(false);
    }
  };

  if (mode === 'operations') {
    return (
      <View style={styles.section}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {ITEM_DOCUMENT_TYPE_FILTERS.map((opt) => {
            const active = typeFilter === opt.value;
            return (
              <TouchableOpacity
                key={opt.value}
                style={[styles.filterChip, active && styles.filterChipActive]}
                onPress={() => setTypeFilter(opt.value)}
              >
                <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {filteredDocs.length === 0 ? (
          <View style={styles.emptyCard}>
            <FileText size={22} color={colors.muted} />
            <Text style={styles.emptyTitle}>Sin operaciones para este filtro</Text>
          </View>
        ) : (
          filteredDocs.map((doc) => (
            <TouchableOpacity
              key={doc.id}
              style={styles.card}
              onPress={() => onSelectDocument(doc)}
            >
              <View style={styles.cardTop}>
                <Text style={styles.docBadge}>{doc.typeLabel || doc.type}</Text>
                <Text style={styles.docDate}>{formatDate(doc.occurredAt)}</Text>
              </View>
              <Text style={styles.cardTitle}>
                Operación #{doc.number}
                {doc.reversedBy ? ' (Anulada)' : ''}
              </Text>
              <View style={styles.cardBottom}>
                <Text style={styles.cardMeta}>
                  {doc.batch ? `Lote: ${doc.batch.name}` : doc.notes || 'Movimiento de stock'}
                </Text>
                <Text style={styles.cardAmount}>{formatMoney(doc.totalCost)}</Text>
              </View>
            </TouchableOpacity>
          ))
        )}
      </View>
    );
  }

  return (
    <View style={styles.section}>
      {incidents.length === 0 ? (
        <View style={styles.emptyCard}>
          <CheckCircle2 size={22} color={colors.success} />
          <Text style={styles.emptyTitle}>No hay novedades ni alertas abiertas.</Text>
        </View>
      ) : (
        incidents.map((inc) => (
          <View key={inc.id} style={styles.card}>
            <View style={styles.cardTop}>
              <Text style={[styles.docBadge, { color: colors.warningText }]}>{inc.typeLabel}</Text>
              <Text style={styles.docDate}>{formatDate(inc.createdAt)}</Text>
            </View>
            {inc.item && <Text style={styles.cardTitle}>{inc.item.name}</Text>}
            <Text style={styles.cardMeta}>{inc.detail}</Text>

            {!inc.resolvesItself && inc.status === 'OPEN' && (
              resolvingId === inc.id ? (
                <View style={styles.resolveForm}>
                  <TextInput
                    style={styles.input}
                    value={resolutionText}
                    onChangeText={setResolutionText}
                    placeholder="Explicá cómo se verificó o resolvió..."
                    placeholderTextColor={colors.muted}
                  />
                  <View style={styles.resolveActions}>
                    <TouchableOpacity onPress={() => setResolvingId(null)}>
                      <Text style={styles.cancelText}>Cancelar</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.resolveBtn}
                      onPress={() => handleResolve(inc.id)}
                      disabled={savingResolution}
                    >
                      {savingResolution ? (
                        <ActivityIndicator size="small" color={colors.onPrimary} />
                      ) : (
                        <Text style={styles.resolveBtnText}>Marcar resuelta</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <TouchableOpacity
                  style={styles.openResolveBtn}
                  onPress={() => {
                    setResolvingId(inc.id);
                    setResolutionText('');
                  }}
                >
                  <Text style={styles.openResolveText}>Resolver novedad</Text>
                </TouchableOpacity>
              )
            )}
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 10 },
  filterRow: { gap: 6, paddingBottom: 4 },
  filterChip: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  filterChipActive: { backgroundColor: colors.primaryBg, borderColor: colors.primary },
  filterChipText: { fontFamily: fonts.medium, fontSize: 12, color: colors.textSecondary },
  filterChipTextActive: { fontFamily: fonts.semibold, color: colors.primary },
  emptyCard: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderSubtle, padding: 18, alignItems: 'center', gap: 6 },
  emptyTitle: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted },
  card: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderSubtle, padding: 12, gap: 4 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  docBadge: { fontFamily: fonts.bold, fontSize: 11, color: colors.primary },
  docDate: { fontFamily: fonts.medium, fontSize: 11, color: colors.muted },
  cardTitle: { fontFamily: fonts.semibold, fontSize: 13, color: colors.text },
  cardBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardMeta: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted, flex: 1 },
  cardAmount: { fontFamily: fonts.bold, fontSize: 13, color: colors.text },
  resolveForm: { marginTop: 6, gap: 6 },
  input: { backgroundColor: colors.surfaceMuted, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 10, paddingVertical: 7, fontFamily: fonts.regular, fontSize: 12, color: colors.text },
  resolveActions: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 10 },
  cancelText: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted },
  resolveBtn: { backgroundColor: colors.primary, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill },
  resolveBtnText: { fontFamily: fonts.semibold, fontSize: 11, color: colors.onPrimary },
  openResolveBtn: { alignSelf: 'flex-start', marginTop: 4, backgroundColor: colors.primaryBg, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill },
  openResolveText: { fontFamily: fonts.semibold, fontSize: 11, color: colors.primary },
});
