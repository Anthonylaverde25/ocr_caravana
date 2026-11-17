import {
  buildCategoryOptions,
  buildItemPayload,
  filterCatalogItems,
  suggestPresentationName,
  validateItemDraft,
} from '../stock/catalog';
import { previewStockCount, validateStockCountDraft } from '../stock/count';
import { toApi } from '../stock/decimal';
import {
  buildInitialStockPayload,
  emptyInitialStockLine,
  previewInitialStockLine,
  validateInitialStockDraft,
  withTrailingInitialStock,
} from '../stock/initialStock';
import { ItemCategory, StockItem, UnitOfMeasure } from '../stock/types';

const MOCK_UNITS: UnitOfMeasure[] = [
  {
    id: 1,
    code: 'ML',
    name: 'Mililitro',
    symbol: 'ml',
    dimension: 'VOLUME',
    dimensionLabel: 'Volumen',
    factorToBase: 0.001,
    isBase: false,
    isConvertible: true,
    isActive: true,
  },
];

const MOCK_ITEM: StockItem = {
  id: 10,
  code: 'ART-0001',
  name: 'Ivermectina 1%',
  description: null,
  type: 'ARTICLE',
  trackStock: true,
  behavior: 'STOCKED_ARTICLE',
  isActive: true,
  unit: { id: 1, code: 'ML', symbol: 'ml', name: 'Mililitro', isConvertible: true },
  category: { id: 2, name: 'Antiparasitarios', path: 'Sanidad › Antiparasitarios' },
  presentationsCount: 1,
  providersCount: 1,
  stock: {
    quantity: '1000.0000',
    unvaluedQuantity: '0.0000',
    value: '25000.0000', // $ 25 / ml
    hasNegative: false,
    hasCritical: false,
  },
};

describe('Stock Catalog (B1), Initial Stock (B2) & Count Discrepancy Rules', () => {
  describe('Catalog B1 rules', () => {
    it('suggests presentation names from packaging, factor and unit symbol', () => {
      expect(suggestPresentationName('Frasco', 500, 'ml')).toBe('Frasco × 500 ml');
      expect(suggestPresentationName('Bolsa', 25, 'kg')).toBe('Bolsa × 25 kg');
      expect(suggestPresentationName('', 100, 'dosis')).toBe('100 dosis');
      expect(suggestPresentationName('Caja', 0, 'u.')).toBe('Caja');
    });

    it('builds hierarchical category options sorted by displayOrder', () => {
      const categories: ItemCategory[] = [
        { id: 1, code: 'SAN', name: 'Sanidad', parentId: null, isActive: true, displayOrder: 1, itemsCount: 0 },
        { id: 2, code: 'ANT', name: 'Antiparasitarios', parentId: 1, isActive: true, displayOrder: 1, itemsCount: 3 },
        { id: 3, code: 'VAC', name: 'Vacunas', parentId: 1, isActive: true, displayOrder: 2, itemsCount: 2 },
      ];
      const opts = buildCategoryOptions(categories);
      expect(opts.map((o) => ({ id: o.id, depth: o.depth, path: o.path }))).toEqual([
        { id: 1, depth: 0, path: 'Sanidad' },
        { id: 2, depth: 1, path: 'Sanidad › Antiparasitarios' },
        { id: 3, depth: 1, path: 'Sanidad › Vacunas' },
      ]);
    });

    it('validates item draft and builds API payload', () => {
      const invalid = validateItemDraft({
        name: '  ',
        behavior: 'STOCKED_ARTICLE',
        unitOfMeasureId: null,
        itemCategoryId: null,
        code: 'invalid code!',
        description: '',
      });
      expect(invalid.valid).toBe(false);
      expect(invalid.errors.name).toBeDefined();
      expect(invalid.errors.unit_of_measure_id).toBeDefined();
      expect(invalid.errors.code).toBeDefined();

      const validDraft = {
        name: ' Rollos de Alfalfa ',
        behavior: 'STOCKED_ARTICLE' as const,
        unitOfMeasureId: 1,
        itemCategoryId: 2,
        code: 'art-0099',
        description: ' Fardo 450kg ',
      };
      expect(validateItemDraft(validDraft).valid).toBe(true);
      expect(buildItemPayload(validDraft)).toEqual({
        name: 'Rollos de Alfalfa',
        behavior: 'STOCKED_ARTICLE',
        unit_of_measure_id: 1,
        item_category_id: 2,
        code: 'ART-0099',
        description: 'Fardo 450kg',
      });
    });

    it('filters catalog items by behavior, category, active state and query', () => {
      const serviceItem: StockItem = {
        ...MOCK_ITEM,
        id: 20,
        code: 'SRV-0001',
        name: 'Ecografía reproductiva',
        type: 'SERVICE',
        trackStock: false,
        behavior: 'SERVICE',
        stock: null,
      };
      const all = [MOCK_ITEM, serviceItem];
      expect(filterCatalogItems(all, '', 'ALL')).toHaveLength(2);
      expect(filterCatalogItems(all, '', 'SERVICE')).toEqual([serviceItem]);
      expect(filterCatalogItems(all, 'eco', 'ALL')).toEqual([serviceItem]);
    });
  });

  describe('Initial Stock (B2) rules', () => {
    it('previews converted quantity and line amount and validates initial stock lines', () => {
      const options = [
        { value: 'p:9', label: 'Frasco × 500 ml', kind: 'presentation' as const, id: 9, factor: 500n * 10n ** 10n },
      ];
      const line = {
        ...emptyInitialStockLine('init-1'),
        itemId: 10,
        inputQuantity: '3',
        inputSource: 'p:9',
        unitPrice: '12000',
      };
      const preview = previewInitialStockLine(line, MOCK_ITEM, options);
      expect(toApi(preview.convertedQuantity!, 4)).toBe('1500.0000');
      expect(toApi(preview.lineAmount!, 2)).toBe('36000.00');

      const lines = withTrailingInitialStock([line]);
      expect(lines).toHaveLength(2);

      const val = validateInitialStockDraft('2026-10-18', lines, '2026-10-18');
      expect(val.valid).toBe(true);

      const built = buildInitialStockPayload(lines, '2026-10-18', 'Inventario arranque', 'uuid-init-1');
      expect(built.lineKeys).toEqual(['init-1']);
      expect(built.payload).toEqual({
        occurred_at: '2026-10-18',
        notes: 'Inventario arranque',
        idempotency_key: 'uuid-init-1',
        lines: [
          {
            item_id: 10,
            input_quantity: '3.0000',
            input_unit_id: null,
            input_presentation_id: 9,
            input_unit_price: '12000.000000',
          },
        ],
      });
    });

    it('accepts zero unit price when cost is unknown, and rejects duplicate items', () => {
      const lines = [
        { key: 'a', itemId: 10, inputQuantity: '5', inputSource: 'u:1', unitPrice: '0' },
        { key: 'b', itemId: 10, inputQuantity: '2', inputSource: 'u:1', unitPrice: '10' },
      ];
      const val = validateInitialStockDraft('2026-10-18', lines, '2026-10-18');
      expect(val.valid).toBe(false);
      expect(val.cellErrors.a).toBeUndefined();
      expect(val.cellErrors.b.item_id).toContain('repetido');
    });
  });

  describe('Physical Count monetary valuation & mandatory reason on discrepancy', () => {
    it('computes monetary difference value and requires reason when discrepancy exists', () => {
      const draft = {
        itemId: 10,
        countedQuantity: '800',
        inputSource: 'u:1',
        occurredAt: '2026-10-18',
        reason: '',
      };
      const preview = previewStockCount(draft, MOCK_ITEM, MOCK_UNITS, [], '1000.0000');
      expect(preview.hasDiscrepancy).toBe(true);
      expect(toApi(preview.differenceBase!, 4)).toBe('-200.0000');
      // -200 ml * $ 25/ml = -$ 5000.00
      expect(toApi(preview.differenceValue!, 2)).toBe('-5000.00');

      const withoutReason = validateStockCountDraft(draft, '2026-10-18', preview.hasDiscrepancy);
      expect(withoutReason.valid).toBe(false);
      expect(withoutReason.errors.reason).toContain('motivo del ajuste');

      const withReason = validateStockCountDraft(
        { ...draft, reason: 'Frasco roto en manga' },
        '2026-10-18',
        preview.hasDiscrepancy
      );
      expect(withReason.valid).toBe(true);
    });
  });
});
