export type ProviderRole = 'livestock' | 'items';

export interface ProviderFarm {
  id: number;
  name: string;
  renspa: string | null;
  location: string | null;
}

/**
 * A provider owned by the active company (D1, D13).
 * - suppliesLivestock: origin of animals (entry orders, ING-01, external batches).
 * - suppliesItems: sells articles or services (fiscal documents, item_provider links).
 */
export interface Provider {
  id: number;
  name: string;
  commercialName: string | null;
  cuit: string;
  location: string | null;
  email: string | null;
  phone: string | null;
  isActive: boolean;
  suppliesLivestock: boolean;
  suppliesItems: boolean;
  farms: ProviderFarm[];
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function formatProviderRoleLabel(provider: Pick<Provider, 'suppliesLivestock' | 'suppliesItems'>): string {
  if (provider.suppliesLivestock && provider.suppliesItems) {
    return 'Hacienda e insumos';
  }
  if (provider.suppliesItems) {
    return 'Insumos y servicios';
  }
  return 'Hacienda';
}

export function filterProviders(
  providers: Provider[],
  query: string,
  role?: ProviderRole | 'ALL'
): Provider[] {
  const q = normalize(query);

  return providers.filter((p) => {
    if (!p.isActive) return false;
    if (role === 'livestock' && !p.suppliesLivestock) return false;
    if (role === 'items' && !p.suppliesItems) return false;

    if (!q) return true;

    const byName = normalize(p.name).includes(q);
    const byCommercial = Boolean(p.commercialName && normalize(p.commercialName).includes(q));
    const byCuit = normalize(p.cuit).includes(q);
    const byFarm = p.farms.some(
      (f) => normalize(f.name).includes(q) || Boolean(f.renspa && normalize(f.renspa).includes(q))
    );

    return byName || byCommercial || byCuit || byFarm;
  });
}
