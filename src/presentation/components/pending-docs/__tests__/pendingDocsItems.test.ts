import {
  flattenOperationalDocs,
  buildPendingDocFilterOptions,
  matchesPendingDocFilter,
  PendingDocumentItem,
} from '../pendingDocsItems';
import { OperationalKpis } from '../../../../infrastructure/api/OperationalKpiApi';

const mockKpis: OperationalKpis = {
  summary: {
    total_pending_documents: 4,
    last_updated_at: '2026-10-10T12:00:00Z',
  },
  categories: {
    entry_orders: {
      key: 'entry_orders',
      template_code: 'DTE',
      title: 'Ingresos / DTe',
      subtitle: 'Recepción',
      icon: 'truck',
      color: '#059669',
      total_pending: 1,
      total_planned_heads: 50,
      breakdown: {},
      items: [
        {
          id: 101,
          code: 'ENT-2026-001',
          status: 'IN_TRANSIT',
          status_label: 'En tránsito',
          planned_heads: 50,
          date: '2026-10-10',
          provider_name: 'Cabaña El Ombú',
          batch_name: 'Lote Recría 1',
        },
      ],
    },
    birth_orders: {
      key: 'birth_orders',
      template_code: 'PAR-01',
      title: 'Nacimientos',
      subtitle: 'Partos',
      icon: 'baby',
      color: '#7C3AED',
      total_pending: 1,
      total_planned_heads: 15,
      breakdown: {},
      items: [
        {
          id: 201,
          code: 'PAR-2026-002',
          status: 'PENDING',
          status_label: 'Pendiente',
          planned_heads: 15,
          date: '2026-10-09',
          batch_name: 'Lote Vacas Rodeo 2',
        },
      ],
    },
    transfer_orders: {
      key: 'transfer_orders',
      template_code: 'MOV',
      title: 'Movimientos',
      subtitle: 'Cambio de lote',
      icon: 'arrow-right-left',
      color: '#0284C7',
      total_pending: 1,
      total_planned_heads: 30,
      breakdown: {},
      items: [
        {
          id: 301,
          code: 'MOV-2026-003',
          status: 'ISSUED',
          status_label: 'Emitida',
          planned_heads: 30,
          date: '2026-10-08',
          source_batch_name: 'Potrero 3',
          batch_name: 'Potrero 5',
        },
      ],
    },
    weaning_orders: {
      key: 'weaning_orders',
      template_code: 'DST',
      title: 'Destetes',
      subtitle: 'Destete precoz o tradicional',
      icon: 'milk',
      color: '#D97706',
      total_pending: 1,
      total_planned_heads: 25,
      breakdown: {},
      items: [
        {
          id: 401,
          code: 'DST-2026-004',
          status: 'DRAFT',
          status_label: 'Borrador',
          planned_heads: 25,
          date: '2026-10-07',
          weaning_type: 'Tradicional',
          batch_name: 'Terneros 2026',
        },
      ],
    },
  },
};

describe('pendingDocsItems', () => {
  it('flattens operational docs across categories attaching template metadata', () => {
    const items = flattenOperationalDocs(mockKpis);
    expect(items.length).toBe(4);
    expect(items[0].code).toBe('ENT-2026-001');
    expect(items[0].templateCode).toBe('DTE');
    expect(items[0].categoryKey).toBe('entry_orders');
    expect(items[1].code).toBe('PAR-2026-002');
    expect(items[1].templateCode).toBe('PAR-01');
    expect(items[1].categoryKey).toBe('birth_orders');
  });

  it('handles null kpis gracefully in flattenOperationalDocs', () => {
    expect(flattenOperationalDocs(null)).toEqual([]);
  });

  it('builds filter options with counts', () => {
    const options = buildPendingDocFilterOptions(mockKpis, 4);
    expect(options).toEqual([
      { value: 'ALL', label: 'Todos (4)' },
      { value: 'entry_orders', label: 'Ingresos (1)' },
      { value: 'birth_orders', label: 'Partos (1)' },
      { value: 'transfer_orders', label: 'Movimientos (1)' },
      { value: 'weaning_orders', label: 'Destetes (1)' },
    ]);
  });

  it('filters by category type', () => {
    const items = flattenOperationalDocs(mockKpis);
    const entryItems = items.filter((item) => matchesPendingDocFilter(item, '', 'entry_orders'));
    expect(entryItems.length).toBe(1);
    expect(entryItems[0].code).toBe('ENT-2026-001');

    const birthItems = items.filter((item) => matchesPendingDocFilter(item, '', 'birth_orders'));
    expect(birthItems.length).toBe(1);
    expect(birthItems[0].code).toBe('PAR-2026-002');
  });

  it('filters by search query', () => {
    const items = flattenOperationalDocs(mockKpis);
    // Search by provider
    const ombu = items.filter((item) => matchesPendingDocFilter(item, 'Ombú', 'ALL'));
    expect(ombu.length).toBe(1);
    expect(ombu[0].code).toBe('ENT-2026-001');

    // Search by code
    const par = items.filter((item) => matchesPendingDocFilter(item, 'PAR-2026', 'ALL'));
    expect(par.length).toBe(1);
    expect(par[0].code).toBe('PAR-2026-002');

    // Search by batch
    const potrero = items.filter((item) => matchesPendingDocFilter(item, 'Potrero 5', 'ALL'));
    expect(potrero.length).toBe(1);
    expect(potrero[0].code).toBe('MOV-2026-003');

    // Search without match
    const none = items.filter((item) => matchesPendingDocFilter(item, 'inexistente', 'ALL'));
    expect(none.length).toBe(0);
  });
});
