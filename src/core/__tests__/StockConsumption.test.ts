import { effectiveBatchHeads, isConsumableBatch } from '../batches/ownBatches';
import { filterProviders, formatProviderRoleLabel, Provider } from '../providers/types';
import {
  buildConsumptionPayload,
  calculateStockKpis,
  emptyConsumptionLine,
  filterStockItems,
  validateConsumptionDraft,
  withTrailingConsumption,
} from '../stock/consumption';
import {
  averageOf,
  convertPreview,
  inputOptions,
  inputSourcePayload,
  previewConsumptionLine,
} from '../stock/conversion';
import {
  buildStockCountPayload,
  previewStockCount,
  validateReversalReason,
  validateStockCountDraft,
} from '../stock/count';
import { dec, toApi } from '../stock/decimal';
import { formatDate, formatMoney, formatQuantity, formatUnitCost } from '../stock/format';
import { StockItem, UnitOfMeasure } from '../stock/types';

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
  {
    id: 2,
    code: 'L',
    name: 'Litro',
    symbol: 'l',
    dimension: 'VOLUME',
    dimensionLabel: 'Volumen',
    factorToBase: 1,
    isBase: true,
    isConvertible: true,
    isActive: true,
  },
  {
    id: 3,
    code: 'DOSE',
    name: 'Dosis',
    symbol: 'dosis',
    dimension: 'COUNT',
    dimensionLabel: 'Conteo',
    factorToBase: null,
    isBase: false,
    isConvertible: false,
    isActive: true,
  },
];

const MOCK_IVERMECTINA: StockItem = {
  id: 10,
  code: 'ART-0001',
  name: 'Ivermectina 1%',
  description: 'Endectocida inyectable',
  type: 'ARTICLE',
  trackStock: true,
  behavior: 'STOCKED_ARTICLE',
  isActive: true,
  unit: { id: 1, code: 'ML', symbol: 'ml', name: 'Mililitro', isConvertible: true },
  category: { id: 5, name: 'Antiparasitarios', path: 'Sanidad › Antiparasitarios' },
  presentationsCount: 1,
  providersCount: 2,
  stock: {
    quantity: '1500.0000',
    unvaluedQuantity: '500.0000',
    value: '24000.0000', // 1000 ml valued at $ 24/ml, 500 ml unvalued from delivery note
    hasNegative: false,
    hasCritical: false,
  },
};

describe('Stock & Consumption pure domain rules', () => {
  describe('decimal & format', () => {
    it('parses es-AR and API decimals accurately and formats quantities and money', () => {
      expect(toApi(dec('12.500,75')!, 4)).toBe('12500.7500');
      expect(formatQuantity('5000.0000', 'ml')).toBe('5.000 ml');
      expect(formatQuantity('35.5000', 'kg')).toBe('35,5 kg');
      expect(formatMoney('180000.0000')).toBe('$ 180.000,00');
      expect(formatUnitCost('24.000000')).toBe('$ 24');
      expect(formatDate('2026-10-18')).toBe('18/10/2026');
    });
  });

  describe('inputOptions & convertPreview', () => {
    it('builds unit, presentation and same-dimension convertible unit options', () => {
      const options = inputOptions(1, MOCK_UNITS, [
        { id: 9, itemId: 10, name: 'Frasco × 500 ml', factorToItemUnit: 500, isActive: true },
      ]);

      expect(options.map((o) => o.value)).toEqual(['u:1', 'p:9', 'u:2']);
      const presentationOpt = options.find((o) => o.value === 'p:9');
      expect(toApi(convertPreview('2', presentationOpt)!, 4)).toBe('1000.0000');

      const literOpt = options.find((o) => o.value === 'u:2');
      expect(toApi(convertPreview('1,5', literOpt)!, 4)).toBe('1500.0000');

      expect(inputSourcePayload('p:9')).toEqual({ input_unit_id: null, input_presentation_id: 9 });
      expect(inputSourcePayload('u:1')).toEqual({ input_unit_id: 1, input_presentation_id: null });
    });

    it('splits valued and unvalued delivery note units when estimating cost', () => {
      const options = inputOptions(1, MOCK_UNITS, [
        { id: 9, itemId: 10, name: 'Frasco × 500 ml', factorToItemUnit: 500, isActive: true },
      ]);

      // Average over valued units: $ 24000 / 1000 ml = $ 24/ml
      expect(toApi(averageOf(MOCK_IVERMECTINA)!, 2)).toBe('24.00');

      // Consuming 1200 ml takes 1000 ml valued ($ 24.000) + 200 ml unvalued (pending cost)
      const preview = previewConsumptionLine('1200', 'u:1', MOCK_IVERMECTINA, options);
      expect(toApi(preview.quantity!, 4)).toBe('1200.0000');
      expect(toApi(preview.estimate!, 2)).toBe('24000.00');
      expect(toApi(preview.pendingUnits!, 4)).toBe('200.0000');
      expect(preview.warning).toContain('remito sin precio');
    });
  });

  describe('validateConsumptionDraft & buildConsumptionPayload', () => {
    it('rejects duplicate items (E7), future dates, and missing heads on batch consumption', () => {
      const lines = [
        { key: 'r1', itemId: 10, inputQuantity: '2', inputSource: 'p:9' },
        { key: 'r2', itemId: 10, inputQuantity: '1', inputSource: 'u:1' },
      ];
      const validation = validateConsumptionDraft(
        {
          batchId: 5,
          batchName: 'Vaquillonas',
          heads: '0',
          occurredAt: '2026-10-25',
          notes: '',
        },
        lines,
        '2026-10-18'
      );

      expect(validation.valid).toBe(false);
      expect(validation.headerErrors.occurred_at).toBeDefined();
      expect(validation.headerErrors.heads_treated).toBeDefined();
      expect(validation.cellErrors.r2.item_id).toContain('dos veces');
    });

    it('builds valid payload with trailing blank lines ignored', () => {
      const lines = withTrailingConsumption([
        { key: 'r1', itemId: 10, inputQuantity: '2,5', inputSource: 'p:9' },
      ]);
      expect(lines).toHaveLength(2);

      const { payload, lineKeys } = buildConsumptionPayload(
        {
          batchId: 5,
          batchName: 'Vaquillonas',
          heads: '45',
          occurredAt: '2026-10-18',
          notes: 'Desparasitación de otoño',
        },
        lines,
        'idem-uuid-1'
      );

      expect(lineKeys).toEqual(['r1']);
      expect(payload).toEqual({
        occurred_at: '2026-10-18',
        batch_id: 5,
        heads_treated: 45,
        notes: 'Desparasitación de otoño',
        idempotency_key: 'idem-uuid-1',
        lines: [
          {
            item_id: 10,
            input_quantity: '2.5000',
            input_unit_id: null,
            input_presentation_id: 9,
          },
        ],
      });
    });
  });

  describe('batches & providers rules (DS10, D1)', () => {
    it('excludes INTERNAL_DEATH and INTERNAL_CONSUMPTION batches from receiving consumption', () => {
      expect(isConsumableBatch({ is_active: true, batch_type_code: 'OPERATIONAL' })).toBe(true);
      expect(isConsumableBatch({ is_active: true, batch_type_code: 'QUARANTINE' })).toBe(true);
      expect(isConsumableBatch({ is_active: true, batch_type_code: 'INTERNAL_DEATH' })).toBe(false);
      expect(isConsumableBatch({ is_active: true, batch_type_code: 'INTERNAL_CONSUMPTION' })).toBe(false);
      expect(isConsumableBatch({ is_active: false, batch_type_code: 'OPERATIONAL' })).toBe(false);
      expect(effectiveBatchHeads({ head_count: 64, caravans_count: 60 })).toBe(64);
    });

    it('filters providers by suppliesLivestock and suppliesItems roles', () => {
      const providers: Provider[] = [
        {
          id: 1,
          name: 'Estancia La Pampa S.A.',
          commercialName: null,
          cuit: '30-11111111-1',
          location: 'La Pampa',
          email: null,
          phone: null,
          isActive: true,
          suppliesLivestock: true,
          suppliesItems: false,
          farms: [{ id: 10, name: 'El Trébol', renspa: '01.02.03.0001', location: null }],
        },
        {
          id: 2,
          name: 'Agroveterinaria El Tala',
          commercialName: 'El Tala Insumos',
          cuit: '30-70845123-4',
          location: 'Rosario',
          email: null,
          phone: null,
          isActive: true,
          suppliesLivestock: false,
          suppliesItems: true,
          farms: [],
        },
      ];

      expect(filterProviders(providers, '', 'livestock').map((p) => p.id)).toEqual([1]);
      expect(filterProviders(providers, '', 'items').map((p) => p.id)).toEqual([2]);
      expect(filterProviders(providers, 'trebol', 'livestock').map((p) => p.id)).toEqual([1]);
      expect(formatProviderRoleLabel(providers[1])).toBe('Insumos y servicios');
    });

    it('calculates stock KPIs and filters stock items', () => {
      const kpis = calculateStockKpis([MOCK_IVERMECTINA]);
      expect(kpis).toEqual({ totalArticles: 1, withStockCount: 1, alertsCount: 0 });
      expect(filterStockItems([MOCK_IVERMECTINA], 'ivermec', 'ALL')).toHaveLength(1);
      expect(filterStockItems([MOCK_IVERMECTINA], '', 'ALERTS')).toHaveLength(0);
    });
  });

  describe('physical stock count & reversal (Etapa 2)', () => {
    it('previews counted quantity in base unit and computes discrepancy against system balance', () => {
      const presentations = [
        { id: 9, itemId: 10, name: 'Frasco 500 ml', factorToItemUnit: 500, isActive: true },
      ];
      // System balance is 1500 ml. Counting 2 flasks (1000 ml) -> difference is -500 ml
      const preview = previewStockCount(
        {
          itemId: 10,
          countedQuantity: '2',
          inputSource: 'p:9',
          occurredAt: '2026-10-18',
          reason: 'Arqueo de galpón',
        },
        MOCK_IVERMECTINA,
        MOCK_UNITS,
        presentations
      );

      expect(toApi(preview.countedBase ?? 0n, 4)).toBe('1000.0000');
      expect(toApi(preview.systemBase, 4)).toBe('1500.0000');
      expect(toApi(preview.differenceBase ?? 0n, 4)).toBe('-500.0000');
      expect(preview.hasDiscrepancy).toBe(true);
    });

    it('allows zero counted quantity in physical count and builds valid payload', () => {
      const draft = {
        itemId: 10,
        countedQuantity: '0',
        inputSource: 'u:1',
        occurredAt: '2026-10-18',
        reason: 'Estante vacío',
      };
      const val = validateStockCountDraft(draft, '2026-10-18');
      expect(val.valid).toBe(true);

      const payload = buildStockCountPayload(draft, '1200.0000', 'count-uuid-1');
      expect(payload).toEqual({
        item_id: 10,
        system_quantity_seen: '1200.0000',
        counted_quantity: '0.0000',
        input_unit_id: 1,
        input_presentation_id: null,
        reason: 'Estante vacío',
        occurred_at: '2026-10-18',
        idempotency_key: 'count-uuid-1',
      });
    });

    it('validates reversal reason', () => {
      expect(validateReversalReason('   ')).toBe('Indicá el motivo de la anulación.');
      expect(validateReversalReason('Error de lote al cargar')).toBeNull();
    });
  });
});
