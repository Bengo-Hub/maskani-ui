'use client';

import { useMemo, useState } from 'react';
import { RecapPanel, asRecap, isRecapComputing, recapBrandFromTenant } from '@bengo-hub/shared-ui-lib/recap';
import { useTenantBranding } from '@bengo-hub/shared-ui-lib/tenant';
import { toast } from 'sonner';
import { useSlug } from '@/hooks/use-access';
import { useRecap, useRefreshRecap } from '@/hooks/use-recap';
import { useSelectedPropertyId } from '@/store/property';

function recentYears(now = new Date()): number[] {
  const y = now.getFullYear();
  return [y, y - 1, y - 2];
}

/**
 * The estate's Year in Review: what was collected, the collection rate, the best month, requests
 * resolved, sales and occupancy, for the property picked in the header (or every property the
 * caller sees). The figures are the dashboard's own, over the year's twelve months.
 */
export default function YearInReviewPage() {
  const slug = useSlug();
  const propertyId = useSelectedPropertyId(slug);
  const years = useMemo(() => recentYears(), []);
  const [year, setYear] = useState(years[0]);
  const { tenant } = useTenantBranding();
  const brand = useMemo(() => recapBrandFromTenant(tenant), [tenant]);
  const q = useRecap(year, propertyId || undefined);
  const refresh = useRefreshRecap();

  const onRefresh = () =>
    refresh.mutate(undefined, {
      onError: () => toast.error('The year in review could not be refreshed.'),
    });

  return (
    <div className="mx-auto w-full max-w-6xl">
      {/* The panel's hero carries the page title (its own h1). */}
      <RecapPanel
        appKey="maskani"
        recap={asRecap(q.data)}
        brand={brand}
        loading={q.isLoading || isRecapComputing(q.data)}
        error={q.isError ? q.error : undefined}
        onRetry={() => void q.refetch()}
        onRefresh={onRefresh}
        refreshing={refresh.isPending}
        years={years}
        year={year}
        onYearChange={setYear}
      />
    </div>
  );
}
