import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View, ActivityIndicator } from 'react-native';
import { Layers, ChevronRight } from 'lucide-react-native';
import { HerdDemographics, CategoryBreakdownItem } from '../../../infrastructure/api/HerdSummaryApi';
import { colors, fonts, radius, shadow } from '../../reader/theme';
import { Card } from '../ui/Card';

interface Props {
  demographics?: HerdDemographics;
  loading?: boolean;
}

type SelectedTab = 'females' | 'males' | 'all';

function thousands(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function HerdCompositionCard({ demographics, loading }: Props) {
  const [selectedTab, setSelectedTab] = useState<SelectedTab>('females');

  if (loading && !demographics) {
    return (
      <Card style={styles.card} padding={18}>
        <View style={styles.loadingRow}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.loadingText}>Calculando composición del rodeo…</Text>
        </View>
      </Card>
    );
  }

  if (!demographics) {
    return null;
  }

  const { females, males } = demographics;
  const totalHeads = females.count + males.count;

  if (totalHeads === 0) {
    return null;
  }

  // Active category list based on selection
  let categoriesToShow: (CategoryBreakdownItem & { sex: 'H' | 'M' })[] = [];
  if (selectedTab === 'females') {
    categoriesToShow = females.categories.map((c) => ({ ...c, sex: 'H' }));
  } else if (selectedTab === 'males') {
    categoriesToShow = males.categories.map((c) => ({ ...c, sex: 'M' }));
  } else {
    const combined = [
      ...females.categories.map((c) => ({ ...c, sex: 'H' as const })),
      ...males.categories.map((c) => ({ ...c, sex: 'M' as const })),
    ];
    combined.sort((a, b) => b.count - a.count);
    categoriesToShow = combined;
  }

  const maxCategoryCount = Math.max(...categoriesToShow.map((c) => c.count), 1);

  return (
    <Card style={styles.card} padding={18}>
      {/* Title & Icon */}
      <View style={styles.header}>
        <View style={styles.iconBox}>
          <Layers size={16} color={colors.primary} />
        </View>
        <View style={styles.titleWrap}>
          <Text style={styles.title}>Composición por sexo y categoría</Text>
          <Text style={styles.subtitle}>Distribución zootécnica de la hacienda propia</Text>
        </View>
      </View>

      {/* Macro Ratio: Females vs Males Segmented Bar */}
      <View style={styles.macroRatioBox}>
        <View style={styles.ratioLabels}>
          <TouchableOpacity
            style={[styles.ratioLabelItem, selectedTab === 'females' && styles.ratioLabelActive]}
            onPress={() => setSelectedTab('females')}
            activeOpacity={0.7}
          >
            <View style={[styles.dot, { backgroundColor: '#EC4899' }]} />
            <Text style={styles.ratioName}>Hembras</Text>
            <Text style={styles.ratioValue}>
              {thousands(females.count)} <Text style={styles.ratioPercent}>({females.percentage}%)</Text>
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.ratioLabelItem, selectedTab === 'males' && styles.ratioLabelActive]}
            onPress={() => setSelectedTab('males')}
            activeOpacity={0.7}
          >
            <View style={[styles.dot, { backgroundColor: '#2563EB' }]} />
            <Text style={styles.ratioName}>Machos</Text>
            <Text style={styles.ratioValue}>
              {thousands(males.count)} <Text style={styles.ratioPercent}>({males.percentage}%)</Text>
            </Text>
          </TouchableOpacity>
        </View>

        {/* Stacked Proportional Bar */}
        <View style={styles.barTrack}>
          <View
            style={[
              styles.barSegment,
              { width: `${Math.max(females.percentage, 2)}%`, backgroundColor: '#EC4899' },
            ]}
          />
          <View
            style={[
              styles.barSegment,
              { width: `${Math.max(males.percentage, 2)}%`, backgroundColor: '#2563EB' },
            ]}
          />
        </View>
      </View>

      {/* Tabs Selector */}
      <View style={styles.tabsRow}>
        <TouchableOpacity
          style={[styles.tab, selectedTab === 'females' && styles.tabActive]}
          onPress={() => setSelectedTab('females')}
          activeOpacity={0.7}
        >
          <Text style={[styles.tabText, selectedTab === 'females' && styles.tabTextActive]}>
            Hembras ({females.categories.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, selectedTab === 'males' && styles.tabActive]}
          onPress={() => setSelectedTab('males')}
          activeOpacity={0.7}
        >
          <Text style={[styles.tabText, selectedTab === 'males' && styles.tabTextActive]}>
            Machos ({males.categories.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, selectedTab === 'all' && styles.tabActive]}
          onPress={() => setSelectedTab('all')}
          activeOpacity={0.7}
        >
          <Text style={[styles.tabText, selectedTab === 'all' && styles.tabTextActive]}>
            Todo el rodeo
          </Text>
        </TouchableOpacity>
      </View>

      {/* Categories Breakdown List */}
      <View style={styles.categoriesList}>
        {categoriesToShow.map((cat, idx) => {
          const ratioToMax = Math.min(Math.max((cat.count / maxCategoryCount) * 100, 4), 100);
          const barColor = cat.sex === 'H' ? '#EC4899' : '#2563EB';

          return (
            <View key={`${cat.id}-${cat.sex}-${idx}`} style={styles.categoryRow}>
              <View style={styles.categoryInfo}>
                <Text style={styles.categoryName} numberOfLines={1}>
                  {cat.name}
                  {selectedTab === 'all' && (
                    <Text style={[styles.sexBadge, { color: barColor }]}>
                      {' '}({cat.sex === 'H' ? 'Hembra' : 'Macho'})
                    </Text>
                  )}
                </Text>
                <Text style={styles.categoryCount}>
                  {thousands(cat.count)}{' '}
                  <Text style={styles.categoryUnit}>cab ({cat.percentage}%)</Text>
                </Text>
              </View>

              {/* Progress Bar */}
              <View style={styles.catBarTrack}>
                <View
                  style={[
                    styles.catBarFill,
                    {
                      width: `${ratioToMax}%`,
                      backgroundColor: barColor,
                    },
                  ]}
                />
              </View>
            </View>
          );
        })}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 14, borderRadius: radius.xl, ...shadow.card },
  loadingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 12 },
  loadingText: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primaryBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleWrap: { flex: 1, gap: 1 },
  title: { fontFamily: fonts.semibold, fontSize: 16, color: colors.text },
  subtitle: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  macroRatioBox: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    padding: 12,
    gap: 8,
  },
  ratioLabels: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ratioLabelItem: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 2 },
  ratioLabelActive: { opacity: 1 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  ratioName: { fontFamily: fonts.medium, fontSize: 13, color: colors.textSecondary },
  ratioValue: { fontFamily: fonts.bold, fontSize: 13, color: colors.text },
  ratioPercent: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted },
  barTrack: {
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.borderSubtle,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  barSegment: { height: '100%' },
  tabsRow: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.pill,
    padding: 3,
    gap: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 7,
    alignItems: 'center',
    borderRadius: radius.pill,
  },
  tabActive: {
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  tabText: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted },
  tabTextActive: { fontFamily: fonts.semibold, color: colors.text },
  categoriesList: { gap: 10, paddingTop: 4 },
  categoryRow: { gap: 4 },
  categoryInfo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  categoryName: { flex: 1, fontFamily: fonts.medium, fontSize: 13, color: colors.text },
  sexBadge: { fontSize: 11, fontFamily: fonts.bold },
  categoryCount: { fontFamily: fonts.bold, fontSize: 13, color: colors.text },
  categoryUnit: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  catBarTrack: { height: 6, borderRadius: 3, backgroundColor: colors.surfaceMuted, overflow: 'hidden' },
  catBarFill: { height: '100%', borderRadius: 3 },
});
