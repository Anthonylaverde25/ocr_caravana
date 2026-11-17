import { MMKV } from 'react-native-mmkv';
import { OwnBatch } from '../../core/batches/types';
import { AuthStore } from '../storage/AuthStore';
import { api, isNoAnswer, unwrap } from './ApiClient';

const storage = new MMKV({
  id: 'batch-storage',
});
const cacheKey = (companyId: number) => `own_batches_cached:${companyId}`;
const cacheAtKey = (companyId: number) => `own_batches_cached_at:${companyId}`;

export interface OwnBatchListResult {
  batches: OwnBatch[];
  /** When the cached copy was saved; null when fresh from server. */
  offlineSince: string | null;
}

export const BatchApi = {
  /**
   * Fetches the company's own batches (/batches?scope=own).
   * When offline (no response from server), returns the last cached copy for that company from MMKV.
   */
  async listOwn(companyId?: number): Promise<OwnBatchListResult> {
    const cid = companyId ?? (await AuthStore.get())?.company.id ?? 0;
    try {
      const res = await api.get<OwnBatch[] | { data: OwnBatch[] }>('/batches', {
        params: { scope: 'own' },
      });
      const batches = unwrap<OwnBatch>(res.data);
      storage.set(cacheKey(cid), JSON.stringify(batches));
      storage.set(cacheAtKey(cid), new Date().toISOString());
      return { batches, offlineSince: null };
    } catch (err) {
      const cached = isNoAnswer(err) ? storage.getString(cacheKey(cid)) : undefined;
      if (cached) {
        try {
          return {
            batches: JSON.parse(cached) as OwnBatch[],
            offlineSince: storage.getString(cacheAtKey(cid)) ?? null,
          };
        } catch {
          // Fall through to throw err
        }
      }
      throw err;
    }
  },
};
