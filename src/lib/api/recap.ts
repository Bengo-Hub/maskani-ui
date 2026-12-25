import { normaliseRecapResult, type RecapResult } from '@bengo-hub/shared-ui-lib/recap';
import { tenantBase as t } from '@/lib/config';
import { apiClient } from './client';

/** GET /recap: the estate's Year in Review (the dashboard's Insights over twelve months). */
export const recapApi = {
  /** The estate's year for the caller's properties, or null when that year is not open yet. */
  async get(slug: string, year: number, propertyId?: string): Promise<RecapResult> {
    return normaliseRecapResult(await apiClient.get<unknown>(`${t(slug)}/recap`, { year, property_id: propertyId }));
  },
  /** The year the dashboard banner promotes now, or null outside the season. */
  async launcher(slug: string, propertyId?: string): Promise<RecapResult> {
    return normaliseRecapResult(
      await apiClient.get<unknown>(`${t(slug)}/recap/launcher`, { property_id: propertyId }, { suppressErrorToast: true }),
    );
  },
  /** Drops the dashboard's cached figures so the next read is fresh (202). */
  async refresh(slug: string): Promise<void> {
    await apiClient.post(`${t(slug)}/recap/refresh`, {});
  },
};
