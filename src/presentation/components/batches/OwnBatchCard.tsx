import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Users, Flame, Eye, Bluetooth, MapPin, PackageMinus } from 'lucide-react-native';
import { OwnBatch } from '../../../core/batches/types';
import { effectiveBatchHeads, isConsumableBatch } from '../../../core/batches/ownBatches';
import { colors, fonts, radius, shadow } from '../../reader/theme';
import { StatusPill } from '../ui/StatusPill';

interface OwnBatchCardProps {
  batch: OwnBatch;
  companyName?: string;
  onViewDetails: (batch: OwnBatch) => void;
  onSelectForReader: (batch: OwnBatch) => void;
  onRegisterConsumption?: (batch: OwnBatch) => void;
}

export function OwnBatchCard({
  batch,
  companyName,
  onViewDetails,
  onSelectForReader,
  onRegisterConsumption,
}: OwnBatchCardProps) {
  const isInService = Boolean(batch.is_in_service || batch.active_service_order);
  const serviceOrderNumber = batch.active_service_order?.order_number || batch.active_service_order?.code;
  const heads = effectiveBatchHeads(batch);
  const canConsume = isConsumableBatch(batch);
  const establishmentLabel = companyName || batch.farm_name || 'Establecimiento propio';

  return (
    <View style={styles.card}>
      {/* Header Row: Title & Active Status */}
      <View style={styles.topRow}>
        <View style={styles.titleWrapper}>
          <Text style={styles.batchName} numberOfLines={1}>
            {batch.name}
          </Text>
          <View style={styles.metaRow}>
            {batch.activity_name && (
              <>
                <Text style={styles.activityText}>{batch.activity_name.toUpperCase()}</Text>
                <Text style={styles.dividerDot}>·</Text>
              </>
            )}
            <Text style={styles.weightText}>
              {batch.current_weight ? `${batch.current_weight} kg/cab` : 'Sin peso'}
            </Text>
          </View>
        </View>

        <StatusPill
          label={batch.is_active ? 'Activo' : 'Inactivo'}
          tone={batch.is_active ? 'success' : 'neutral'}
        />
      </View>

      {/* Establishment & RENSPA (D21) */}
      <View style={styles.farmRow}>
        <MapPin size={13} color={colors.muted} />
        <Text style={styles.farmText} numberOfLines={1}>
          {establishmentLabel}
          {batch.renspa ? ` · RENSPA ${batch.renspa}` : ''}
        </Text>
      </View>

      {/* Chips Row: Heads, Type, Service */}
      <View style={styles.chipsRow}>
        <View style={styles.headsChip}>
          <Users size={13} color={colors.primary} />
          <Text style={styles.headsChipText}>{heads} Cabezas</Text>
        </View>

        {batch.batch_type_name && (
          <View style={styles.typeChip}>
            <Text style={styles.typeChipText} numberOfLines={1}>
              {batch.batch_type_name.toUpperCase()}
            </Text>
          </View>
        )}

        {isInService && (
          <View style={styles.serviceChip}>
            <Flame size={12} color="#EA580C" />
            <Text style={styles.serviceChipText} numberOfLines={1}>
              {serviceOrderNumber ? `Entore (${serviceOrderNumber})` : 'En Entore'}
            </Text>
          </View>
        )}
      </View>

      {/* Footer Actions */}
      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={styles.detailButton}
          onPress={() => onViewDetails(batch)}
          activeOpacity={0.7}
        >
          <Eye size={15} color={colors.primary} />
          <Text style={styles.detailButtonText}>Detalle</Text>
        </TouchableOpacity>

        {canConsume && onRegisterConsumption && (
          <TouchableOpacity
            style={styles.consumeButton}
            onPress={() => onRegisterConsumption(batch)}
            activeOpacity={0.75}
          >
            <PackageMinus size={15} color={colors.primary} />
            <Text style={styles.consumeButtonText}>Consumo</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.readerButton}
          onPress={() => onSelectForReader(batch)}
          activeOpacity={0.8}
        >
          <Bluetooth size={15} color={colors.onPrimary} />
          <Text style={styles.readerButtonText}>Caravanas</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    ...shadow.card,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  titleWrapper: { flex: 1, gap: 2 },
  batchName: {
    fontFamily: fonts.semibold,
    fontSize: 17,
    color: colors.text,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  activityText: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: colors.primary,
    letterSpacing: 0.5,
  },
  dividerDot: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: colors.muted,
  },
  weightText: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textSecondary,
  },
  farmRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  farmText: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
    flex: 1,
  },
  chipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  headsChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primaryBg,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  headsChipText: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.primary,
  },
  typeChip: {
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  typeChipText: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textSecondary,
  },
  serviceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  serviceChipText: {
    fontFamily: fonts.bold,
    fontSize: 11,
    color: '#EA580C',
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  detailButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 7,
    paddingHorizontal: 11,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
  },
  detailButtonText: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.primary,
  },
  consumeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 7,
    paddingHorizontal: 11,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryBg,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  consumeButtonText: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    color: colors.primary,
  },
  readerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  readerButtonText: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.onPrimary,
  },
});
