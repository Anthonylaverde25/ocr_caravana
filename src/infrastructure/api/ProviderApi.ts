import { MMKV } from 'react-native-mmkv';
import { Provider, ProviderFarm, ProviderRole } from '../../core/providers/types';
import { AuthStore } from '../storage/AuthStore';
import { api, isNoAnswer, unwrap } from './ApiClient';

const storage = new MMKV({ id: 'provider-storage' });

const cacheKey = (companyId: number, role: ProviderRole | 'ALL') => `providers:${companyId}:${role}`;
const cacheAtKey = (companyId: number, role: ProviderRole | 'ALL') => `providers_at:${companyId}:${role}`;

export interface ProviderListResult {
  providers: Provider[];
  offlineSince: string | null;
}

function mapFarm(raw: any): ProviderFarm {
  return {
    id: Number(raw.id),
    name: String(raw.name ?? ''),
    renspa: raw.renspa ?? null,
    location: raw.location ?? null,
  };
}

function mapProvider(raw: any): Provider {
  return {
    id: Number(raw.id),
    name: String(raw.name ?? ''),
    commercialName: raw.commercial_name ?? null,
    cuit: String(raw.cuit ?? ''),
    location: raw.location ?? null,
    email: raw.email ?? null,
    phone: raw.phone ?? null,
    isActive: raw.is_active !== false,
    suppliesLivestock: raw.supplies_livestock !== false,
    suppliesItems: Boolean(raw.supplies_items),
    farms: Array.isArray(raw.farms) ? raw.farms.map(mapFarm) : [],
  };
}

export const ProviderApi = {
  /**
   * Lists the active company's providers, optionally filtered by role ('livestock' | 'items').
   * Keeps one cached copy per company and role in MMKV for offline operation.
   */
  async list(supplies?: ProviderRole, companyId?: number): Promise<ProviderListResult> {
    const cid = companyId ?? (await AuthStore.get())?.company.id ?? 0;
    const roleKey: ProviderRole | 'ALL' = supplies ?? 'ALL';

    try {
      const res = await api.get('/providers', {
        params: supplies ? { supplies } : undefined,
      });
      const providers = unwrap<any>(res.data).map(mapProvider);
      storage.set(cacheKey(cid, roleKey), JSON.stringify(providers));
      storage.set(cacheAtKey(cid, roleKey), new Date().toISOString());
      return { providers, offlineSince: null };
    } catch (err) {
      const cached = isNoAnswer(err) ? storage.getString(cacheKey(cid, roleKey)) : undefined;
      if (cached) {
        try {
          return {
            providers: JSON.parse(cached) as Provider[],
            offlineSince: storage.getString(cacheAtKey(cid, roleKey)) ?? null,
          };
        } catch {
          // Broken cache falls through
        }
      }
      throw err;
    }
  },

  /** Updates a provider's roles (`PATCH /providers/{id}/roles` - B1). */
  async updateRoles(
    providerId: number,
    roles: { supplies_livestock: boolean; supplies_items: boolean }
  ): Promise<Provider> {
    const { data } = await api.patch(`/providers/${providerId}/roles`, roles);
    return mapProvider(data?.data ?? data);
  },
};
