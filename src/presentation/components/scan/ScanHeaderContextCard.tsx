import React, { useEffect, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Building2, Calendar, ChevronDown, ChevronUp, FileText, ShieldCheck, Tag, X } from 'lucide-react-native';
import type { Provider } from '../../../core/providers/types';
import { WorkTemplateCode, WorkTemplateContext } from '../../../core/work-templates/types';
import { ProviderApi } from '../../../infrastructure/api/ProviderApi';
import { colors, fonts, radius } from '../../reader/theme';

interface ScanHeaderContextCardProps {
  templateCode: WorkTemplateCode;
  templateTitle: string;
  category: string;
  context: WorkTemplateContext;
  onContextChange: (updated: WorkTemplateContext) => void;
}

export function ScanHeaderContextCard({
  templateCode,
  templateTitle,
  category,
  context,
  onContextChange,
}: ScanHeaderContextCardProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [providerModalOpen, setProviderModalOpen] = useState(false);
  const [livestockProviders, setLivestockProviders] = useState<Provider[]>([]);

  useEffect(() => {
    if (!providerModalOpen) return;
    let active = true;
    ProviderApi.list('livestock').then(({ providers }) => {
      if (active) setLivestockProviders(providers);
    });
    return () => {
      active = false;
    };
  }, [providerModalOpen]);

  const handleFieldChange = (field: keyof WorkTemplateContext, value: string) => {
    onContextChange({
      ...context,
      [field]: value,
    });
  };

  const handleSelectProvider = (provider: Provider) => {
    const firstFarmRenspa = provider.farms?.[0]?.renspa;
    onContextChange({
      ...context,
      provider_cuit: provider.cuit || '',
      ...(firstFarmRenspa ? { provider_renspa: firstFarmRenspa } : {}),
    });
    setProviderModalOpen(false);
  };

  return (
    <View style={styles.card}>
      <TouchableOpacity
        style={styles.headerRow}
        onPress={() => setIsExpanded(!isExpanded)}
        activeOpacity={0.7}
      >
        <View style={styles.headerLeft}>
          <View style={styles.badgeRow}>
            <View style={styles.codeBadge}>
              <Text style={styles.codeBadgeText}>{templateCode}</Text>
            </View>
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryBadgeText}>{category}</Text>
            </View>
          </View>
          <Text style={styles.templateTitle} numberOfLines={1}>
            {templateTitle}
          </Text>
        </View>

        <View style={styles.expandIconWrap}>
          {isExpanded ? (
            <ChevronUp size={20} color={colors.muted} />
          ) : (
            <ChevronDown size={20} color={colors.muted} />
          )}
        </View>
      </TouchableOpacity>

      {isExpanded && (
        <View style={styles.body}>
          <View style={styles.fieldsGrid}>
            {/* Lote / Batch Name */}
            <View style={styles.fieldBox}>
              <View style={styles.fieldLabelRow}>
                <Tag size={12} color={colors.muted} />
                <Text style={styles.fieldLabel}>Lote Asignado</Text>
              </View>
              <TextInput
                style={styles.input}
                value={context.batch_name || context.lote || ''}
                onChangeText={(val) => handleFieldChange('batch_name', val)}
                placeholder="Nombre de lote"
                placeholderTextColor={colors.subtle}
              />
            </View>

            {/* Fecha */}
            <View style={styles.fieldBox}>
              <View style={styles.fieldLabelRow}>
                <Calendar size={12} color={colors.muted} />
                <Text style={styles.fieldLabel}>Fecha de Trabajo</Text>
              </View>
              <TextInput
                style={styles.input}
                value={context.entry_date || context.evaluation_date || ''}
                onChangeText={(val) => handleFieldChange('entry_date', val)}
                placeholder="AAAA-MM-DD"
                placeholderTextColor={colors.subtle}
              />
            </View>

            {/* DTE / Guía */}
            <View style={styles.fieldBox}>
              <View style={styles.fieldLabelRow}>
                <FileText size={12} color={colors.muted} />
                <Text style={styles.fieldLabel}>Guía / DTE</Text>
              </View>
              <TextInput
                style={styles.input}
                value={context.guia_dte || ''}
                onChangeText={(val) => handleFieldChange('guia_dte', val)}
                placeholder="Ej. DTE-004812"
                placeholderTextColor={colors.subtle}
              />
            </View>

            {/* CUIT / RENSPA o Veterinario según plantilla */}
            {templateCode === 'TOR-01' ? (
              <View style={styles.fieldBox}>
                <View style={styles.fieldLabelRow}>
                  <ShieldCheck size={12} color={colors.muted} />
                  <Text style={styles.fieldLabel}>Veterinario / Matrícula</Text>
                </View>
                <TextInput
                  style={styles.input}
                  value={context.veterinarian_name || ''}
                  onChangeText={(val) => handleFieldChange('veterinarian_name', val)}
                  placeholder="Dr. Nombre y Apellido"
                  placeholderTextColor={colors.subtle}
                />
              </View>
            ) : (
              <View style={styles.fieldBox}>
                <View style={styles.fieldLabelBetween}>
                  <View style={styles.fieldLabelRow}>
                    <ShieldCheck size={12} color={colors.muted} />
                    <Text style={styles.fieldLabel}>CUIT Proveedor de Hacienda</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.pickProviderBtn}
                    onPress={() => setProviderModalOpen(true)}
                  >
                    <Building2 size={12} color={colors.primary} />
                    <Text style={styles.pickProviderBtnText}>Elegir proveedor</Text>
                  </TouchableOpacity>
                </View>
                <TextInput
                  style={styles.input}
                  value={context.provider_cuit || ''}
                  onChangeText={(val) => handleFieldChange('provider_cuit', val)}
                  placeholder="30-..."
                  placeholderTextColor={colors.subtle}
                />
              </View>
            )}
          </View>
        </View>
      )}

      <Modal
        visible={providerModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setProviderModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Elegí el proveedor de hacienda</Text>
              <TouchableOpacity onPress={() => setProviderModalOpen(false)}>
                <X size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalList}>
              {livestockProviders.length === 0 ? (
                <Text style={styles.emptyModalText}>
                  No hay proveedores de hacienda registrados en este establecimiento.
                </Text>
              ) : (
                livestockProviders.map((prov) => (
                  <TouchableOpacity
                    key={prov.id}
                    style={styles.modalOption}
                    onPress={() => handleSelectProvider(prov)}
                  >
                    <Text style={styles.modalOptionTitle}>{prov.name}</Text>
                    <Text style={styles.modalOptionMeta}>
                      {[
                        prov.cuit ? `CUIT ${prov.cuit}` : 'Sin CUIT',
                        prov.farms?.[0]?.renspa
                          ? `RENSPA ${prov.farms[0].renspa}`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </Text>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    backgroundColor: colors.surfaceMuted,
  },
  headerLeft: {
    flex: 1,
    gap: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  codeBadge: {
    backgroundColor: colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  codeBadgeText: {
    color: colors.surface,
    fontSize: 11,
    fontFamily: fonts.semibold,
  },
  categoryBadge: {
    backgroundColor: colors.infoBg,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.infoBg,
  },
  categoryBadgeText: {
    color: colors.info,
    fontSize: 10,
    fontFamily: fonts.semibold,
  },
  templateTitle: {
    fontSize: 14,
    fontFamily: fonts.semibold,
    color: colors.text,
  },
  expandIconWrap: {
    padding: 4,
  },
  body: {
    padding: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  fieldsGrid: {
    gap: 10,
  },
  fieldBox: {
    gap: 4,
  },
  fieldLabelBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fieldLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  fieldLabel: {
    fontSize: 11,
    fontFamily: fonts.medium,
    color: colors.textSecondary,
  },
  pickProviderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryBg,
  },
  pickProviderBtnText: {
    fontFamily: fonts.semibold,
    fontSize: 11,
    color: colors.primary,
  },
  input: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.text,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    maxHeight: '70%',
    paddingBottom: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  modalTitle: {
    fontFamily: fonts.semibold,
    fontSize: 16,
    color: colors.text,
  },
  modalList: {
    paddingHorizontal: 16,
  },
  modalOption: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
    gap: 2,
  },
  modalOptionTitle: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.text,
  },
  modalOptionMeta: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
  },
  emptyModalText: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.muted,
    paddingVertical: 20,
    textAlign: 'center',
  },
});
