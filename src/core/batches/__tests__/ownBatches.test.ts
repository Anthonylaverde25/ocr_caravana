import { calculateOwnBatchesKpis, filterOwnBatches } from '../ownBatches';
import { OwnBatch } from '../types';

describe('ownBatches pure domain', () => {
  const mockBatches: OwnBatch[] = [
    {
      id: 1,
      name: 'RODEO CRIA GENERAL',
      farm_name: 'La Rinconada',
      activity_name: 'Cría',
      caravans_count: 120,
      is_active: true,
      is_in_service: true,
      active_service_order: {
        id: 10,
        order_number: 'SO-101',
        status: 'APPROVED',
      },
    },
    {
      id: 2,
      name: 'TERNEROS DESTETE',
      farm_name: 'Don Pedro',
      activity_name: 'Recría',
      caravans_count: 85,
      is_active: true,
      is_in_service: false,
    },
    {
      id: 3,
      name: 'NOVILLOS INVERNADA',
      farm_name: 'La Rinconada',
      activity_name: 'Invernada',
      caravans_count: 50,
      is_active: false,
      is_in_service: false,
    },
  ];

  describe('calculateOwnBatchesKpis', () => {
    it('accurately calculates aggregated KPIs', () => {
      const kpis = calculateOwnBatchesKpis(mockBatches);
      expect(kpis.totalBatches).toBe(3);
      expect(kpis.totalHeads).toBe(255);
      expect(kpis.activeBatches).toBe(2);
      expect(kpis.inServiceCount).toBe(1);
    });

    it('returns zero stats on empty array', () => {
      const kpis = calculateOwnBatchesKpis([]);
      expect(kpis).toEqual({
        totalBatches: 0,
        totalHeads: 0,
        inServiceCount: 0,
        activeBatches: 0,
      });
    });
  });

  describe('filterOwnBatches', () => {
    it('returns all batches when query is empty and filter is ALL', () => {
      const result = filterOwnBatches(mockBatches, '', 'ALL');
      expect(result).toHaveLength(3);
    });

    it('filters active batches', () => {
      const result = filterOwnBatches(mockBatches, '', 'ACTIVE');
      expect(result).toHaveLength(2);
      expect(result.map((b) => b.id)).toEqual([1, 2]);
    });

    it('filters inactive batches', () => {
      const result = filterOwnBatches(mockBatches, '', 'INACTIVE');
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe(3);
    });

    it('filters batches in service (entore)', () => {
      const result = filterOwnBatches(mockBatches, '', 'IN_SERVICE');
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe(1);
    });

    it('matches query ignoring accents and casing', () => {
      const byName = filterOwnBatches(mockBatches, 'general', 'ALL');
      expect(byName).toHaveLength(1);
      expect(byName[0].id).toBe(1);

      // 'cria' matches both 'Cría' and 'Recría' substring
      const bySubstring = filterOwnBatches(mockBatches, 'cria', 'ALL');
      expect(bySubstring).toHaveLength(2);

      const byFarm = filterOwnBatches(mockBatches, 'rinconada', 'ALL');
      expect(byFarm).toHaveLength(2);

      const byActivity = filterOwnBatches(mockBatches, 'recria', 'ALL');
      expect(byActivity).toHaveLength(1);
      expect(byActivity[0].id).toBe(2);
    });
  });
});
