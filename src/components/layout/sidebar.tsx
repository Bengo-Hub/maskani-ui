'use client';

import { Suspense, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useTheme } from 'next-themes';
import { TenantAppSidebar, useTenantBranding } from '@bengo-hub/shared-ui-lib/tenant';
import type { AppSidebarGroup, AppSidebarItem } from '@bengo-hub/shared-ui-lib/navigation';
import { useRecapNavBadge } from '@bengo-hub/shared-ui-lib/recap';
import { useSlug } from '@/hooks/use-access';
import { navPathActive, splitNavPath, visibleNav, type NavGroup, type NavItem } from '@/lib/nav';
import { estateName } from '@/lib/utils';
import { useAuthStore } from '@/store/auth';
import { useSelectedPropertyId } from '@/store/property';

/** Element id of the sidebar, for the header menu button's aria-controls. */
export const SIDEBAR_ID = 'app-sidebar';

const EMPTY_SEARCH = new URLSearchParams();

interface Entry {
  path: string;
  /** Active on its own path only (an item that had sub-pages, or one marked exact). */
  exact: boolean;
  /** Longer paths and more query keys are more specific, so the deepest match wins. */
  score: number;
}

/**
 * Flattens the two-level nav tree onto the shared single-level sidebar: each section's plain
 * items form one labelled group, and each item with sub-pages (Billing, Collections, Settings...)
 * becomes its own foldable group after it, as does a sub-page that has its own sub-pages
 * (Charges and funds, Lists). A parent whose page no child repeats stays as the group's first row.
 */
function toGroups(nav: NavGroup[], base: string, recapBadge?: string): { groups: AppSidebarGroup[]; entries: Map<string, Entry> } {
  const entries = new Map<string, Entry>();
  const groups: AppSidebarGroup[] = [];

  const toItem = (item: NavItem, fallbackIcon?: NavItem['icon'], parentRow = false): AppSidebarItem => {
    const key = `${parentRow ? 'parent:' : ''}${item.path}|${item.label}`;
    const { pathname, query } = splitNavPath(item.path);
    entries.set(key, {
      path: item.path,
      exact: parentRow || !!item.children?.length || !!item.exact,
      score: pathname.length * 100 + [...query.keys()].length,
    });
    const badge = item.path === '/reports/year-in-review' ? recapBadge : undefined;
    return { key, label: item.label, href: `${base}${item.path}`, icon: item.icon ?? fallbackIcon, badge };
  };

  const pushBranch = (item: NavItem, label: string, inheritedIcon?: NavItem['icon']) => {
    const icon = item.icon ?? inheritedIcon;
    const children = item.children ?? [];
    const rows: AppSidebarItem[] = [];
    if (!children.some((c) => c.path === item.path)) rows.push(toItem(item, icon, true));
    const nested: NavItem[] = [];
    for (const c of children) {
      if (c.children?.length) nested.push(c);
      else rows.push(toItem(c, icon));
    }
    groups.push({ key: `${label}/${item.path}`, label, items: rows, defaultOpen: false });
    for (const n of nested) pushBranch(n, n.label, n.icon ?? icon);
  };

  for (const g of nav) {
    const plain = g.items.filter((i) => !i.children?.length);
    if (plain.length > 0) groups.push({ key: g.label, label: g.label, items: plain.map((i) => toItem(i)) });
    for (const i of g.items) if (i.children?.length) pushBranch(i, i.label);
  }
  return { groups, entries };
}

function humanRole(role: string): string {
  return role.replace(/[_-]+/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
}

function SidebarBody({
  search,
  collapsed,
  onCollapsedChange,
  mobileOpen,
  onMobileOpenChange,
}: SidebarProps & { search: URLSearchParams }) {
  const slug = useSlug();
  const pathname = usePathname() ?? '';
  const me = useAuthStore((s) => s.me);
  const logout = useAuthStore((s) => s.logout);
  const propertyId = useSelectedPropertyId(slug);
  const { tenant } = useTenantBranding();
  const { resolvedTheme, setTheme } = useTheme();

  const base = `/${slug}`;
  const nav = useMemo(() => visibleNav(me, propertyId), [me, propertyId]);
  // "New" on Year in Review while the season runs, until the page is opened.
  const recapBadge = useRecapNavBadge('maskani');
  const { groups, entries } = useMemo(() => toGroups(nav, base, recapBadge), [nav, base, recapBadge]);

  const loc = pathname.slice(base.length) || '/';
  // The deepest matching row is the active one, so a parent and its child never both fill and a
  // tab child (?tab=arrears) wins over its page.
  const matches = useMemo(() => {
    const hit = new Map<string, number>();
    for (const [key, e] of entries) if (navPathActive(e.path, loc, search, e.exact)) hit.set(key, e.score);
    return hit;
  }, [entries, loc, search]);
  const best = Math.max(-1, ...matches.values());
  const isActive = useCallback((item: AppSidebarItem) => matches.get(item.key ?? '') === best, [matches, best]);

  const hasTenantLogo = !!tenant?.logoUrl;
  const name = estateName(tenant?.orgName) || 'Maskani';
  const userName = me?.user?.name || me?.email || 'Account';
  const role = me?.roles?.[0];

  return (
    <TenantAppSidebar
      id={SIDEBAR_ID}
      brand={{
        name,
        href: `${base}/dashboard`,
        // The tenant's own logo when set in SSO branding; Maskani's otherwise.
        ...(hasTenantLogo
          ? {}
          : { logoUrl: '/brand/maskani-logo.svg', darkLogoUrl: '/brand/maskani-logo-dark.svg', iconUrl: '/brand/maskani-icon.svg', logoVariant: 'wordmark' as const }),
        badge: me?.is_platform_owner ? 'Platform' : undefined,
      }}
      groups={groups}
      pathname={pathname}
      isActive={isActive}
      LinkComponent={Link}
      user={me ? { name: userName, email: me.email, subtitle: role ? humanRole(role) : null } : null}
      onSignOut={() => void logout(slug)}
      theme={{ isDark: resolvedTheme === 'dark', onToggle: () => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark') }}
      collapsed={collapsed}
      onCollapsedChange={onCollapsedChange}
      mobileOpen={mobileOpen}
      onMobileOpenChange={onMobileOpenChange}
    />
  );
}

function SearchAwareSidebar(props: SidebarProps) {
  const searchParams = useSearchParams();
  const search = useMemo(() => new URLSearchParams(searchParams?.toString() ?? ''), [searchParams]);
  return <SidebarBody {...props} search={search} />;
}

interface SidebarProps {
  collapsed: boolean;
  onCollapsedChange: (collapsed: boolean) => void;
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
}

/**
 * The shared tenant sidebar (shared-ui-lib AppSidebar): sticky from 1024px with the icon rail,
 * a drawer below that. Items follow modules and permissions at the selected property.
 */
export function Sidebar(props: SidebarProps) {
  return (
    <Suspense fallback={<SidebarBody {...props} search={EMPTY_SEARCH} />}>
      <SearchAwareSidebar {...props} />
    </Suspense>
  );
}
