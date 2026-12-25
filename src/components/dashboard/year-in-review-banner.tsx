'use client';

import { useMemo } from 'react';
import { RecapLauncher, asRecap, recapBrandFromTenant } from '@bengo-hub/shared-ui-lib/recap';
import { useTenantBranding } from '@bengo-hub/shared-ui-lib/tenant';
import { useRecapLauncher } from '@/hooks/use-recap';

/**
 * Year in Review banner at the top of the dashboard in season, for staff who can see reports.
 * maskani-api decides the dates; outside the season nothing renders. The first visit of the
 * season opens the one-time spotlight.
 */
export function YearInReviewBanner({ slug, propertyId }: { slug: string; propertyId?: string }) {
  const launcher = useRecapLauncher(propertyId || undefined);
  const { tenant } = useTenantBranding();
  const brand = useMemo(() => recapBrandFromTenant(tenant), [tenant]);
  return (
    <RecapLauncher
      recap={asRecap(launcher.data)}
      brand={brand}
      appKey="maskani"
      href={`/${slug}/reports/year-in-review`}
      className="mb-5"
    />
  );
}
