import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Layers, Plus } from 'lucide-react-native';
import { suggestPresentationName } from '../../../../core/stock/catalog';
import { behaviorLabel } from '../../../../core/stock/consumption';
import { formatQuantity } from '../../../../core/stock/format';
import { StockItemDetail } from '../../../../core/stock/types';
import { readStockApiErrors, StockApi } from '../../../../infrastructure/api/StockApi';
import { colors, fonts, radius } from '../../../reader/theme';
import { ItemProvidersSection } from './ItemProvidersSection';

interface ItemCatalogInfoTabProps {
  detail: StockItemDetail | null;
  unitSymbol: string;
  loading: boolean;
  onReload: () => void;
}

export function ItemCatalogInfoTab({
  detail,
  unitSymbol,
  loading,
  onReload,
}: ItemCatalogInfoTabProps) {
  const [addingPres, setAddingPres] = useState(false);
  const [packaging, setPackaging] = useState('');
  const [factor, setFactor] = useState('');
  const [presName, setPresName] = useState('');
  const [nameTouched, setNameTouched] = useState(false);
  const [presError, setPresError] = useState<string | null>(null);
  const [savingPres, setSavingPres] = useState(false);

  const factorNum = Number(factor.replace(',', '.'));
  useEffect(() => {
    if (!nameTouched) {
      setPresName(suggestPresentationName(packaging, factorNum, unitSymbol));
    }
  }, [packaging, factorNum, unitSymbol, nameTouched]);

  if (loading || !detail) {
    return (
      <View style={styles.loadingRow}>
        <ActivityIndicator size="small" color={colors.primary} />
        <Text style={styles.loadingText}>Cargando ficha, presentaciones y proveedores…</Text>
      </View>
    );
  }

  const handleAddPresentation = async () => {
    if (!(factorNum > 0)) {
      setPresError(`Tiene que contener más de 0 ${unitSymbol}.`);
      return;
    }
    if (!presName.trim()) {
      setPresError('Poné un nombre para la presentación.');
      return;
    }
    setSavingPres(true);
    setPresError(null);
    try {
      await StockApi.addPresentation(detail.id, presName.trim(), factorNum);
      setAddingPres(false);
      setPackaging('');
      setFactor('');
      setPresName('');
      setNameTouched(false);
      onReload();
    } catch (err) {
      const parsed = readStockApiErrors(err, 'No se pudo agregar la presentación.');
      setPresError(parsed.fields.name || parsed.fields.factor_to_item_unit || parsed.domain);
    } finally {
      setSavingPres(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.metaCard}>
        <Text style={styles.metaRow}>
          <Text style={styles.metaStrong}>Código: </Text>
          {detail.code} · {behaviorLabel(detail.behavior)}
        </Text>
        <Text style={styles.metaRow}>
          <Text style={styles.metaStrong}>Categoría: </Text>
          {detail.category?.path || 'Sin categoría'}
        </Text>
        {detail.description ? (
          <Text style={styles.metaRow}>
            <Text style={styles.metaStrong}>Descripción: </Text>
            {detail.description}
          </Text>
        ) : null}
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionLeft}>
            <Layers size={15} color={colors.primary} />
            <Text style={styles.sectionTitle}>Presentaciones ({detail.presentations.length})</Text>
          </View>
          <TouchableOpacity style={styles.actionPill} onPress={() => setAddingPres((v) => !v)}>
            <Plus size={13} color={colors.primary} />
            <Text style={styles.actionPillText}>{addingPres ? 'Cerrar' : 'Agregar'}</Text>
          </TouchableOpacity>
        </View>

        {addingPres && (
          <View style={styles.formBox}>
            <View style={styles.inlineInputs}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                value={packaging}
                onChangeText={setPackaging}
                placeholder="Envase (Ej. Frasco)"
                placeholderTextColor={colors.subtle}
              />
              <TextInput
                style={[styles.input, { width: 100 }]}
                value={factor}
                onChangeText={setFactor}
                keyboardType="decimal-pad"
                placeholder={`Cant. ${unitSymbol}`}
                placeholderTextColor={colors.subtle}
              />
            </View>
            <TextInput
              style={styles.input}
              value={presName}
              onChangeText={(v) => {
                setPresName(v);
                setNameTouched(true);
              }}
              placeholder={`Nombre (Ej. Frasco × 500 ${unitSymbol})`}
              placeholderTextColor={colors.subtle}
            />
            {presError && <Text style={styles.errText}>{presError}</Text>}
            <TouchableOpacity
              style={styles.saveBtn}
              onPress={handleAddPresentation}
              disabled={savingPres}
            >
              <Text style={styles.saveBtnText}>
                {savingPres ? 'Guardando…' : 'Guardar presentación'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {detail.presentations.length === 0 ? (
          <Text style={styles.emptyText}>
            Sin presentaciones comerciales; se opera directamente en {unitSymbol}.
          </Text>
        ) : (
          detail.presentations.map((pres) => (
            <View key={pres.id} style={styles.rowCard}>
              <Text style={styles.rowCardTitle}>{pres.name}</Text>
              <Text style={styles.rowCardMeta}>
                Equivale a {formatQuantity(String(pres.factorToItemUnit))} {unitSymbol}
              </Text>
            </View>
          ))
        )}
      </View>

      <ItemProvidersSection detail={detail} onReload={onReload} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 14 },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 14 },
  loadingText: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  metaCard: { backgroundColor: colors.surfaceMuted, borderRadius: radius.md, padding: 11, gap: 3 },
  metaRow: { fontFamily: fonts.regular, fontSize: 12, color: colors.text },
  metaStrong: { fontFamily: fonts.semibold, color: colors.textSecondary },
  section: { gap: 8 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: colors.borderSubtle, paddingBottom: 5 },
  sectionLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sectionTitle: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
  actionPill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.primaryBg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  actionPillText: { fontFamily: fonts.semibold, fontSize: 11, color: colors.primary },
  formBox: { backgroundColor: colors.surfaceMuted, borderRadius: radius.md, padding: 10, gap: 8 },
  inlineInputs: { flexDirection: 'row', gap: 8 },
  input: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 7, fontFamily: fonts.regular, fontSize: 13, color: colors.text },
  saveBtn: { backgroundColor: colors.primary, borderRadius: radius.pill, paddingVertical: 9, alignItems: 'center' },
  saveBtnText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.onPrimary },
  errText: { fontFamily: fonts.regular, fontSize: 11, color: colors.danger },
  emptyText: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  rowCard: { backgroundColor: colors.surfaceMuted, borderRadius: radius.md, padding: 11, gap: 3 },
  rowCardTitle: { fontFamily: fonts.semibold, fontSize: 13, color: colors.text },
  rowCardMeta: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
});
