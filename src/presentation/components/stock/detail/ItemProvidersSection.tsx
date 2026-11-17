import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Building2, Check, Star } from 'lucide-react-native';
import { Provider } from '../../../../core/providers/types';
import { formatDate, formatUnitCost } from '../../../../core/stock/format';
import { StockItemDetail } from '../../../../core/stock/types';
import { ProviderApi } from '../../../../infrastructure/api/ProviderApi';
import { readStockApiErrors, StockApi } from '../../../../infrastructure/api/StockApi';
import { colors, fonts, radius } from '../../../reader/theme';

interface Props {
  detail: StockItemDetail;
  onReload: () => void;
}

export function ItemProvidersSection({ detail, onReload }: Props) {
  const [editing, setEditing] = useState(false);
  const [availableProviders, setAvailableProviders] = useState<Provider[]>([]);
  const [selectedProvIds, setSelectedProvIds] = useState<number[]>([]);
  const [preferredId, setPreferredId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const openEditor = async () => {
    setEditing(true);
    setSelectedProvIds(detail.providers.map((p) => p.providerId));
    setPreferredId(detail.providers.find((p) => p.isPreferred)?.providerId ?? null);
    try {
      const res = await ProviderApi.list('items');
      setAvailableProviders(res.providers);
    } catch {
      setAvailableProviders([]);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await StockApi.syncItemProviders(
        detail.id,
        selectedProvIds.map((id) => ({
          provider_id: id,
          lead_time_days: detail.providers.find((p) => p.providerId === id)?.leadTimeDays ?? null,
          is_preferred: preferredId === id,
        }))
      );
      setEditing(false);
      onReload();
    } catch (err) {
      Alert.alert('Error', readStockApiErrors(err).domain ?? 'No se pudo vincular proveedores.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionLeft}>
          <Building2 size={15} color={colors.primary} />
          <Text style={styles.sectionTitle}>Proveedores ({detail.providers.length})</Text>
        </View>
        <TouchableOpacity
          style={styles.actionPill}
          onPress={() => (editing ? setEditing(false) : void openEditor())}
        >
          <Text style={styles.actionPillText}>{editing ? 'Cancelar' : 'Vincular'}</Text>
        </TouchableOpacity>
      </View>

      {editing ? (
        <View style={styles.formBox}>
          {availableProviders.map((prov) => {
            const checked = selectedProvIds.includes(prov.id);
            const isPref = preferredId === prov.id;
            return (
              <View key={prov.id} style={styles.provSelectRow}>
                <TouchableOpacity
                  style={styles.provCheckLeft}
                  onPress={() =>
                    setSelectedProvIds((prev) =>
                      checked ? prev.filter((id) => id !== prov.id) : [...prev, prov.id]
                    )
                  }
                >
                  <Check size={14} color={checked ? colors.primary : colors.subtle} />
                  <Text style={styles.rowCardTitle}>{prov.name}</Text>
                </TouchableOpacity>
                {checked && (
                  <TouchableOpacity onPress={() => setPreferredId(isPref ? null : prov.id)}>
                    <Star size={15} color={isPref ? colors.warningText : colors.subtle} />
                  </TouchableOpacity>
                )}
              </View>
            );
          })}
          <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
            <Text style={styles.saveBtnText}>
              {saving ? 'Guardando…' : 'Guardar proveedores vinculados'}
            </Text>
          </TouchableOpacity>
        </View>
      ) : detail.providers.length === 0 ? (
        <Text style={styles.emptyText}>Todavía no hay proveedores vinculados a este ítem.</Text>
      ) : (
        detail.providers.map((prov) => (
          <View key={prov.providerId} style={styles.rowCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.rowCardTitle}>
                {prov.name} {prov.isPreferred ? '★' : ''}
              </Text>
              {prov.lastPurchase?.unitPrice && (
                <Text style={styles.priceBadge}>
                  Últ. {formatUnitCost(prov.lastPurchase.unitPrice)}
                </Text>
              )}
            </View>
            <Text style={styles.rowCardMeta}>
              {[
                prov.cuit ? `CUIT ${prov.cuit}` : null,
                prov.lastPurchase?.issuedAt
                  ? `Últ. compra: ${formatDate(prov.lastPurchase.issuedAt)}`
                  : null,
              ]
                .filter(Boolean)
                .join(' · ') || 'Proveedor vinculado'}
            </Text>
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 8 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: colors.borderSubtle, paddingBottom: 5 },
  sectionLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sectionTitle: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
  actionPill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.primaryBg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  actionPillText: { fontFamily: fonts.semibold, fontSize: 11, color: colors.primary },
  formBox: { backgroundColor: colors.surfaceMuted, borderRadius: radius.md, padding: 10, gap: 8 },
  saveBtn: { backgroundColor: colors.primary, borderRadius: radius.pill, paddingVertical: 9, alignItems: 'center' },
  saveBtnText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.onPrimary },
  emptyText: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  rowCard: { backgroundColor: colors.surfaceMuted, borderRadius: radius.md, padding: 11, gap: 3 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowCardTitle: { fontFamily: fonts.semibold, fontSize: 13, color: colors.text },
  rowCardMeta: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  priceBadge: { fontFamily: fonts.semibold, fontSize: 11, color: colors.primary },
  provSelectRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 },
  provCheckLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
});
