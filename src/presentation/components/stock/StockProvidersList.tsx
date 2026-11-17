import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Provider } from '../../../core/providers/types';
import { ProviderApi } from '../../../infrastructure/api/ProviderApi';
import { colors, fonts, radius } from '../../reader/theme';

interface Props {
  providers: Provider[];
  onUpdated: () => void;
}

export function StockProvidersList({ providers, onUpdated }: Props) {
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const handleToggleItemProvider = async (provider: Provider) => {
    setUpdatingId(provider.id);
    try {
      await ProviderApi.updateRoles(provider.id, {
        supplies_livestock: provider.suppliesLivestock,
        supplies_items: !provider.suppliesItems,
      });
      onUpdated();
    } catch {
      // Keep current state if rejected by backend (e.g. both roles false)
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Proveedores comerciales ({providers.length})</Text>

      {providers.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>Todavía no hay proveedores registrados.</Text>
        </View>
      ) : (
        providers.map((prov) => (
          <View key={prov.id} style={styles.card}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{prov.name}</Text>
              <Text style={styles.meta}>
                {[
                  prov.cuit ? `CUIT ${prov.cuit}` : null,
                  prov.phone,
                  prov.location,
                ]
                  .filter(Boolean)
                  .join(' • ') || 'Sin datos de contacto adicionales'}
              </Text>
            </View>
            <TouchableOpacity
              style={[
                styles.roleChip,
                prov.suppliesItems ? styles.roleChipActive : styles.roleChipMuted,
              ]}
              onPress={() => handleToggleItemProvider(prov)}
              disabled={updatingId === prov.id}
            >
              {updatingId === prov.id ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Text
                  style={[
                    styles.roleChipText,
                    prov.suppliesItems && styles.roleChipTextActive,
                  ]}
                >
                  {prov.suppliesItems ? 'Insumos activo' : 'Habilitar insumos'}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 10 },
  title: { fontFamily: fonts.bold, fontSize: 13, color: colors.text },
  emptyCard: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderSubtle, padding: 18, alignItems: 'center' },
  emptyText: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  card: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderSubtle, padding: 12 },
  name: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
  meta: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted, marginTop: 2 },
  roleChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill, borderWidth: 1 },
  roleChipActive: { backgroundColor: colors.primaryBg, borderColor: colors.primary },
  roleChipMuted: { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
  roleChipText: { fontFamily: fonts.semibold, fontSize: 11, color: colors.muted },
  roleChipTextActive: { color: colors.primary },
});
