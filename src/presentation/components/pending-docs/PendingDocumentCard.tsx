import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Calendar, Layers, Building2, ChevronRight, FileText, Truck, ArrowRight } from 'lucide-react-native';
import { Card } from '../ui/Card';
import { StatusPill, StatusTone } from '../ui/StatusPill';
import { PendingDocumentItem } from './pendingDocsItems';
import { colors, fonts, radius } from '../../reader/theme';

interface PendingDocumentCardProps {
  item: PendingDocumentItem;
  onNavigateAction?: (item: PendingDocumentItem) => void;
}

function getStatusTone(status: string): StatusTone {
  switch (status.toUpperCase()) {
    case 'IN_TRANSIT':
      return 'info';
    case 'PARTIAL':
    case 'PENDING':
    case 'AWAITING_DTE':
      return 'warning';
    case 'ISSUED':
    case 'COMPLETED':
      return 'success';
    default:
      return 'neutral';
  }
}

export function PendingDocumentCard({ item, onNavigateAction }: PendingDocumentCardProps) {
  const getActionConfig = () => {
    switch (item.categoryKey) {
      case 'entry_orders':
        return { label: 'Ir a DTe / Recepción', icon: Truck };
      case 'birth_orders':
        return { label: 'Escanear planilla PAR-01', icon: FileText };
      case 'transfer_orders':
        return { label: 'Ver lote en manga', icon: Layers };
      case 'weaning_orders':
        return { label: 'Procesar destete', icon: FileText };
      default:
        return { label: 'Ver detalles', icon: ChevronRight };
    }
  };

  const action = getActionConfig();
  const ActionIcon = action.icon;

  return (
    <Card style={styles.card}>
      {/* Header Row: Template Badge & Status */}
      <View style={styles.topRow}>
        <View style={styles.templateBadgeWrapper}>
          <View
            style={[
              styles.templateBadge,
              { backgroundColor: `${item.categoryColor}15`, borderColor: `${item.categoryColor}35` },
            ]}
          >
            <Text style={[styles.templateBadgeText, { color: item.categoryColor }]}>
              {item.templateCode}
            </Text>
          </View>
          <Text style={styles.categoryTitleText}>{item.categoryTitle}</Text>
        </View>

        <StatusPill label={item.status_label} tone={getStatusTone(item.status)} />
      </View>

      {/* Main Info Row: Code, Heads & Date */}
      <View style={styles.mainInfo}>
        <View style={styles.codeRow}>
          <Text style={styles.codeText}>{item.code}</Text>
          <Text style={styles.headsBadge}>{item.planned_heads} cabezas</Text>
        </View>

        <View style={styles.metaRow}>
          {item.date ? (
            <View style={styles.metaItem}>
              <Calendar size={13} color={colors.muted} />
              <Text style={styles.metaText}>{item.date}</Text>
            </View>
          ) : null}

          {item.weaning_type ? (
            <View style={styles.metaItem}>
              <Text style={styles.metaText}>Tipo: {item.weaning_type}</Text>
            </View>
          ) : null}
        </View>
      </View>

      {/* Context Details: Provider and Batches */}
      {(item.provider_name || item.batch_name || item.source_batch_name) && (
        <View style={styles.detailsContainer}>
          {item.provider_name ? (
            <View style={styles.detailLine}>
              <Building2 size={13} color={colors.muted} />
              <Text style={styles.detailText} numberOfLines={1}>
                {item.provider_name}
              </Text>
            </View>
          ) : null}

          {item.source_batch_name && item.batch_name ? (
            <View style={styles.detailLine}>
              <Layers size={13} color={colors.muted} />
              <Text style={styles.detailText} numberOfLines={1}>
                {item.source_batch_name}
              </Text>
              <ArrowRight size={11} color={colors.muted} />
              <Text style={styles.detailTextBold} numberOfLines={1}>
                {item.batch_name}
              </Text>
            </View>
          ) : item.batch_name ? (
            <View style={styles.detailLine}>
              <Layers size={13} color={colors.muted} />
              <Text style={styles.detailText} numberOfLines={1}>
                Lote: <Text style={styles.detailTextBold}>{item.batch_name}</Text>
              </Text>
            </View>
          ) : null}
        </View>
      )}

      {/* Action Footer */}
      {onNavigateAction && (
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => onNavigateAction(item)}
          activeOpacity={0.7}
        >
          <View style={styles.actionLeft}>
            <ActionIcon size={14} color={colors.primary} />
            <Text style={styles.actionText}>{action.label}</Text>
          </View>
          <ChevronRight size={15} color={colors.primary} />
        </TouchableOpacity>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12, padding: 16 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  templateBadgeWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  templateBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.sm,
    borderWidth: 1,
  },
  templateBadgeText: {
    fontFamily: fonts.bold,
    fontSize: 11,
    letterSpacing: 0.5,
  },
  categoryTitleText: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.muted,
    flex: 1,
  },
  mainInfo: { gap: 4 },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  codeText: {
    fontFamily: fonts.semibold,
    fontSize: 17,
    color: colors.text,
  },
  headsBadge: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.primaryDark,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
  },
  detailsContainer: {
    backgroundColor: colors.surfaceMuted,
    padding: 10,
    borderRadius: radius.md,
    gap: 6,
  },
  detailLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailText: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.textSecondary,
    flexShrink: 1,
  },
  detailTextBold: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.text,
    flexShrink: 1,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  actionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionText: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.primary,
  },
});
