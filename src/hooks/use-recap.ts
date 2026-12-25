'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { RecapResult } from '@bengo-hub/shared-ui-lib/recap';
import { recapApi } from '@/lib/api/recap';
import { useAccess, useSlug } from './use-access';

const KEY = 'maskani-recap';

/** The estate's Year in Review for the selected property (or every property the caller sees). */
export function useRecap(year: number, propertyId?: string) {
  const slug = useSlug();
  const { can } = useAccess();
  return useQuery({
    queryKey: [KEY, slug, year, propertyId ?? ''],
    queryFn: () => recapApi.get(slug, year, propertyId),
    enabled: can('reports.view') && !!slug && year > 2000,
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });
}

/** The dashboard banner's recap; quiet on errors. */
export function useRecapLauncher(propertyId?: string) {
  const slug = useSlug();
  const { can } = useAccess();
  return useQuery({
    queryKey: [KEY, 'launcher', slug, propertyId ?? ''],
    queryFn: () => recapApi.launcher(slug, propertyId).catch(() => null),
    enabled: can('reports.view') && !!slug,
    staleTime: 60 * 60 * 1000,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

export function useRefreshRecap() {
  const slug = useSlug();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => recapApi.refresh(slug),
    onSuccess: () => {
      // Show "computing" until the refetch below lands (the same placeholder pos-ui uses).
      qc.setQueriesData({ queryKey: [KEY, slug] }, { status: 'computing' } as RecapResult);
      void qc.invalidateQueries({ queryKey: [KEY, slug] });
    },
  });
}
