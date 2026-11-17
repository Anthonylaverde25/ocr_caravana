import React from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { X, Bluetooth, Flame, MapPin, Scale, Utensils, Info, PackageMinus } from 'lucide-react-native';
import { OwnBatch } from '../../../core/batches/types';
import { effectiveBatchHeads, isConsumableBatch } from '../../../core/batches/ownBatches';
import { colors, fonts, radius } from '../../reader/theme';
import { StatusPill } from '../ui/StatusPill';
import { BatchConsumptionSection } from './BatchConsumptionSection';

interface BatchDetailModalProps {
  batch: OwnBatch | null;
  companyName?: string;
  consumptionReloadKey?: number;
  onClose: () => void;
  onSelectForReader: (batch: OwnBatch) => void;
  onRegisterConsumption?: (batch: OwnBatch) => void;
}

export function BatchDetailModal({
  batch,
  companyName,
  consumptionReloadKey = 0,
  onClose,
  onSelectForReader,
  onRegisterConsumption,
}: BatchDetailModalProps) {
  if (!batch) return null;

  const isInService = Boolean(batch.is_in_service || batch.active_service_order);
  const serviceOrder = batch.active_service_order;
  const heads = effectiveBatchHeads(batch);
  const canConsume = isConsumableBatch(batch);

  return (
    <Modal visible={Boolean(batch)} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheetContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTitleWrap}>
              <Text style={styles.title} numberOfLines={1}>
                {batch.name}
              </Text>
              <Text style={styles.subtitle}>
                {batch.activity_name || 'Sin actividad'} · {batch.batch_type_name || 'Lote Propio'}
              </Text>
            </View>

            <TouchableOpacity style={styles.closeButton} onPress={onClose} hitSlop={10}>
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Content */}
          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            {/* Status & Service Banner */}
            <View style={styles.statusBanner}>
              <StatusPill
                label={batch.is_active ? 'Lote Activo' : 'Lote Inactivo'}
                tone={batch.is_active ? 'success' : 'neutral'}
              />
              {isInService && (
                <View style={styles.entorePill}>
                  <Flame size={14} color="#EA580C" />
                  <Text style={styles.entorePillText}>En Entore Activo</Text>
                </View>
              )}
            </View>

            {/* Farm & Location (D21) */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Ubicación & Establecimiento</Text>
              <View style={styles.infoRow}>
                <MapPin size={16} color={colors.primary} />
                <View style={styles.infoCol}>
                  <Text style={styles.infoLabel}>Establecimiento propio (Compañía)</Text>
                  <Text style={styles.infoValue}>
                    {companyName || batch.farm_name || 'Establecimiento propio'}
                  </Text>
                </View>
              </View>
              {batch.renspa && (
                <View style={styles.infoRow}>
                  <Info size={16} color={colors.primary} />
                  <View style={styles.infoCol}>
                    <Text style={styles.infoLabel}>RENSPA Oficial</Text>
                    <Text style={styles.infoValue}>{batch.renspa}</Text>
                  </View>
                </View>
              )}
            </View>

            {/* Animals & Weighing */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Población & Pesaje</Text>
              <View style={styles.metricsGrid}>
                <View style={styles.metricCard}>
                  <Text style={styles.metricVal}>{heads}</Text>
                  <Text style={styles.metricLab}>Cabezas totales</Text>
                </View>
                <View style={styles.metricCard}>
                  <Text style={styles.metricVal}>
                    {batch.current_weight ? `${batch.current_weight} kg` : '-'}
                  </Text>
                  <Text style={styles.metricLab}>Peso promedio</Text>
                </View>
              </View>

              {(batch.min_weight !== null && batch.min_weight !== undefined) ||
              (batch.max_weight !== null && batch.max_weight !== undefined) ? (
                <View style={styles.infoRow}>
                  <Scale size={16} color={colors.primary} />
                  <View style={styles.infoCol}>
                    <Text style={styles.infoLabel}>Rango de pesos</Text>
                    <Text style={styles.infoValue}>
                      {batch.min_weight ? `${batch.min_weight} kg mín.` : ''}
                      {batch.min_weight && batch.max_weight ? ' - ' : ''}
                      {batch.max_weight ? `${batch.max_weight} kg máx.` : ''}
                    </Text>
                  </View>
                </View>
              ) : null}
            </View>

            {/* Consumptions & Services History */}
            <BatchConsumptionSection
              batchId={batch.id}
              canConsume={canConsume && Boolean(onRegisterConsumption)}
              reloadKey={consumptionReloadKey}
              onRegisterConsumption={() => {
                if (onRegisterConsumption) {
                  onRegisterConsumption(batch);
                }
              }}
            />

            {/* Management & Feed */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Manejo & Alimentación</Text>
              <View style={styles.infoRow}>
                <Utensils size={16} color={colors.primary} />
                <View style={styles.infoCol}>
                  <Text style={styles.infoLabel}>Comportamiento a comedero</Text>
                  <Text style={styles.infoValue}>
                    {batch.knows_to_eat ? 'Sabe comer a comedero' : 'No declarado / Pastoreo'}
                  </Text>
                </View>
              </View>

              <View style={styles.infoRow}>
                <Info size={16} color={colors.primary} />
                <View style={styles.infoCol}>
                  <Text style={styles.infoLabel}>Sistema de manejo</Text>
                  <Text style={styles.infoValue}>
                    {batch.is_confined === true
                      ? 'Confinado (Corral / Feedlot)'
                      : batch.is_confined === false
                      ? 'Extensivo (Campo / Pastoreo)'
                      : 'No especificado'}
                  </Text>
                </View>
              </View>
            </View>

            {/* Active Service Order */}
            {isInService && serviceOrder && (
              <View style={styles.serviceSection}>
                <Text style={styles.serviceSectionTitle}>Servicio de Entore Asociado</Text>
                <Text style={styles.serviceText}>
                  Orden: <Text style={styles.bold}>{serviceOrder.order_number || serviceOrder.code || 'S/N'}</Text>
                </Text>
                {serviceOrder.planned_start_date && (
                  <Text style={styles.serviceText}>
                    Inicio planificado: {serviceOrder.planned_start_date}
                  </Text>
                )}
              </View>
            )}

            {/* Observations */}
            {batch.observaciones && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Observaciones</Text>
                <Text style={styles.observacionesText}>{batch.observaciones}</Text>
              </View>
            )}
          </ScrollView>

          {/* Footer Bar */}
          <View style={styles.footer}>
            {canConsume && onRegisterConsumption && (
              <TouchableOpacity
                style={styles.secondaryActionBtn}
                onPress={() => onRegisterConsumption(batch)}
                activeOpacity={0.8}
              >
                <PackageMinus size={16} color={colors.primary} />
                <Text style={styles.secondaryActionBtnText}>Registrar consumo</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => {
                onClose();
                onSelectForReader(batch);
              }}
              activeOpacity={0.8}
            >
              <Bluetooth size={16} color={colors.onPrimary} />
              <Text style={styles.actionBtnText}>Leer caravanas</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    maxHeight: '85%',
    paddingBottom: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  headerTitleWrap: { flex: 1, gap: 2 },
  title: {
    fontFamily: fonts.bold,
    fontSize: 18,
    color: colors.text,
  },
  subtitle: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.muted,
  },
  closeButton: {
    padding: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
  },
  content: {
    padding: 20,
    gap: 18,
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  entorePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  entorePillText: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: '#EA580C',
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.text,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
    paddingBottom: 4,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 2,
  },
  infoCol: { flex: 1, gap: 1 },
  infoLabel: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
  },
  infoValue: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.text,
  },
  metricsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginVertical: 4,
  },
  metricCard: {
    flex: 1,
    backgroundColor: colors.primaryBg,
    borderRadius: radius.md,
    padding: 12,
    alignItems: 'center',
    gap: 2,
  },
  metricVal: {
    fontFamily: fonts.bold,
    fontSize: 20,
    color: colors.primary,
  },
  metricLab: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textSecondary,
  },
  serviceSection: {
    backgroundColor: '#FFF7ED',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#FED7AA',
    padding: 12,
    gap: 6,
  },
  serviceSectionTitle: {
    fontFamily: fonts.bold,
    fontSize: 13,
    color: '#EA580C',
  },
  serviceText: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.text,
  },
  bold: { fontFamily: fonts.bold },
  observacionesText: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  secondaryActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primaryBg,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radius.pill,
    paddingVertical: 13,
  },
  secondaryActionBtnText: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.primary,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingVertical: 13,
  },
  actionBtnText: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.onPrimary,
  },
});
