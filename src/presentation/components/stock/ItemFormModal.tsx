import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Lock, X } from 'lucide-react-native';
import {
  buildCategoryOptions,
  buildItemPayload,
  validateItemDraft,
} from '../../../core/stock/catalog';
import {
  ItemBehavior,
  ItemCategoryOption,
  StockItemDetail,
  UnitOfMeasure,
} from '../../../core/stock/types';
import { readStockApiErrors, StockApi } from '../../../infrastructure/api/StockApi';
import { colors, fonts, radius } from '../../reader/theme';

interface Props {
  visible: boolean;
  editingItem?: StockItemDetail | null;
  units: UnitOfMeasure[];
  onClose: () => void;
  onSaved: (item: StockItemDetail) => void;
}

const BEHAVIOR_OPTIONS: { value: ItemBehavior; label: string; hint: string }[] = [
  { value: 'STOCKED_ARTICLE', label: 'Stockeable', hint: 'Controla saldo y PPP en galpón' },
  { value: 'EXPENSE_ARTICLE', label: 'Gasto directo', hint: 'Insumo sin control de stock' },
  { value: 'SERVICE', label: 'Servicio', hint: 'Honorario, flete o labor' },
];

export function ItemFormModal({ visible, editingItem, units, onClose, onSaved }: Props) {
  const [name, setName] = useState('');
  const [behavior, setBehavior] = useState<ItemBehavior>('STOCKED_ARTICLE');
  const [unitOfMeasureId, setUnitOfMeasureId] = useState<number | null>(null);
  const [itemCategoryId, setItemCategoryId] = useState<number | null>(null);
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [categories, setCategories] = useState<ItemCategoryOption[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [domainError, setDomainError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const locked = Boolean(editingItem?.hasMovements);

  useEffect(() => {
    if (!visible) return;
    StockApi.listCategories()
      .then((list) => setCategories(buildCategoryOptions(list)))
      .catch(() => {});

    if (editingItem) {
      setName(editingItem.name);
      setBehavior(editingItem.behavior);
      setUnitOfMeasureId(editingItem.unit?.id ?? units[0]?.id ?? null);
      setItemCategoryId(editingItem.category?.id ?? null);
      setCode(editingItem.code ?? '');
      setDescription(editingItem.description ?? '');
      setIsActive(editingItem.isActive);
    } else {
      setName('');
      setBehavior('STOCKED_ARTICLE');
      setUnitOfMeasureId(units[0]?.id ?? null);
      setItemCategoryId(null);
      setCode('');
      setDescription('');
      setIsActive(true);
    }
    setErrors({});
    setDomainError(null);
  }, [visible, editingItem, units]);

  const handleSave = async () => {
    const check = validateItemDraft({
      name,
      behavior,
      unitOfMeasureId,
      itemCategoryId,
      code,
      description,
    });
    setErrors(check.errors);
    setDomainError(null);
    if (!check.valid) return;

    setSaving(true);
    try {
      const payload = buildItemPayload({
        name,
        behavior,
        unitOfMeasureId,
        itemCategoryId,
        code,
        description,
      });
      let saved = editingItem
        ? await StockApi.updateItem(editingItem.id, payload)
        : await StockApi.createItem(payload);

      if (editingItem && editingItem.isActive !== isActive) {
        saved = await StockApi.setItemActive(editingItem.id, isActive);
      }
      onSaved(saved);
      onClose();
    } catch (err) {
      const parsed = readStockApiErrors(err, 'No se pudo guardar el ítem.');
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
            <Text style={styles.title}>
              {editingItem ? 'Editar ítem de catálogo' : 'Nuevo ítem de catálogo'}
            </Text>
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

            {locked && (
              <View style={styles.lockBox}>
                <Lock size={14} color={colors.warningText} />
                <Text style={styles.lockText}>
                  Tiene movimientos registrados: comportamiento y unidad base bloqueados.
                </Text>
              </View>
            )}

            <Text style={styles.label}>Nombre *</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Ej. Ivermectina 1%, Maíz partido..."
              placeholderTextColor={colors.muted}
            />
            {errors.name ? <Text style={styles.fieldErr}>{errors.name}</Text> : null}

            <Text style={styles.label}>Comportamiento *</Text>
            <View style={styles.chipsWrap}>
              {BEHAVIOR_OPTIONS.map((opt) => {
                const active = behavior === opt.value;
                return (
                  <TouchableOpacity key={opt.value} disabled={locked} style={[styles.chip, active && styles.chipActive, locked && { opacity: 0.6 }]} onPress={() => setBehavior(opt.value)}>
                    <Text style={[styles.chipTitle, active && styles.chipTextActive]}>{opt.label}</Text>
                    <Text style={styles.chipHint}>{opt.hint}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>Unidad de medida base *</Text>
            <View style={styles.chipsWrap}>
              {units.map((u) => {
                const active = unitOfMeasureId === u.id;
                return (
                  <TouchableOpacity key={u.id} disabled={locked} style={[styles.pillChip, active && styles.chipActive, locked && { opacity: 0.6 }]} onPress={() => setUnitOfMeasureId(u.id)}>
                    <Text style={[styles.chipTitle, active && styles.chipTextActive]}>{u.name} ({u.symbol})</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            {errors.unit_of_measure_id ? <Text style={styles.fieldErr}>{errors.unit_of_measure_id}</Text> : null}

            {categories.length > 0 && (
              <>
                <Text style={styles.label}>Rubro / Categoría</Text>
                <View style={styles.chipsWrap}>
                  <TouchableOpacity style={[styles.pillChip, itemCategoryId === null && styles.chipActive]} onPress={() => setItemCategoryId(null)}>
                    <Text style={[styles.chipTitle, itemCategoryId === null && styles.chipTextActive]}>Sin categoría</Text>
                  </TouchableOpacity>
                  {categories.map((cat) => (
                    <TouchableOpacity key={cat.id} style={[styles.pillChip, itemCategoryId === cat.id && styles.chipActive]} onPress={() => setItemCategoryId(cat.id)}>
                      <Text style={[styles.chipTitle, itemCategoryId === cat.id && styles.chipTextActive]}>{cat.path}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            <Text style={styles.label}>Código interno / SKU (opcional)</Text>
            <TextInput style={styles.input} value={code} onChangeText={setCode} autoCapitalize="characters" placeholder="Ej. SAN-IVER-500" placeholderTextColor={colors.muted} />
            {errors.code ? <Text style={styles.fieldErr}>{errors.code}</Text> : null}

            <Text style={styles.label}>Descripción (opcional)</Text>
            <TextInput style={[styles.input, { minHeight: 56 }]} value={description} onChangeText={setDescription} multiline placeholder="Notas o especificaciones..." placeholderTextColor={colors.muted} />

            {editingItem && (
              <View style={styles.switchRow}>
                <Text style={styles.label}>Ítem activo</Text>
                <Switch value={isActive} onValueChange={setIsActive} />
              </View>
            )}
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity style={styles.submitBtn} onPress={handleSave} disabled={saving}>
              {saving ? <ActivityIndicator size="small" color={colors.onPrimary} /> : <Text style={styles.submitText}>{editingItem ? 'Guardar cambios' : 'Crear ítem'}</Text>}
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
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 18, backgroundColor: colors.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
  title: { fontFamily: fonts.bold, fontSize: 17, color: colors.text },
  closeBtn: { padding: 6, borderRadius: radius.pill, backgroundColor: colors.surfaceMuted },
  body: { padding: 16, gap: 10 },
  errorBox: { backgroundColor: colors.dangerBg, borderRadius: radius.md, padding: 10 },
  errorText: { fontFamily: fonts.medium, fontSize: 12, color: colors.danger },
  lockBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.warningBg, padding: 10, borderRadius: radius.md },
  lockText: { flex: 1, fontFamily: fonts.medium, fontSize: 12, color: colors.warningText },
  label: { fontFamily: fonts.medium, fontSize: 11, color: colors.muted },
  input: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderSubtle, borderRadius: radius.md, paddingHorizontal: 10, paddingVertical: 9, fontFamily: fonts.regular, fontSize: 13, color: colors.text },
  fieldErr: { fontFamily: fonts.medium, fontSize: 11, color: colors.danger },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { flexGrow: 1, padding: 10, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  pillChip: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primaryBg, borderColor: colors.primary },
  chipTitle: { fontFamily: fonts.semibold, fontSize: 12, color: colors.text },
  chipTextActive: { color: colors.primary },
  chipHint: { fontFamily: fonts.regular, fontSize: 10, color: colors.muted, marginTop: 2 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  footer: { paddingHorizontal: 16, paddingTop: 10 },
  submitBtn: { alignItems: 'center', backgroundColor: colors.primary, paddingVertical: 13, borderRadius: radius.pill },
  submitText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.onPrimary },
});
