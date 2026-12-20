'use client';

import { useState } from 'react';
import { Menu, Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { AppSwitcherTrigger, serviceTagsFromAccessToken, useVisibleServices } from '@bengo-hub/shared-ui-lib/app-switcher';
import { AccountPanel } from '@bengo-hub/shared-ui-lib/account-panel';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { IconButton, WithTooltip } from '@/components/common/icon-button';
import { useSlug } from '@/hooks/use-access';
import { APP_URL, AUTH_UI_URL, SSO_URL, TREASURY_UI_URL } from '@/lib/config';
import { initials } from '@/lib/utils';
import { useAuthStore, hasPermission } from '@/store/auth';
import { PropertySwitcher } from './property-switcher';
import { TenantSwitcher } from './tenant-switcher';

// Literal env expressions so the bundler inlines them (see shared-ui-lib service-registry docs).
const SERVICE_URLS = {
  maskani: APP_URL,
  treasury: TREASURY_UI_URL,
  erp: process.env.NEXT_PUBLIC_ERP_UI_URL || 'https://erp.codevertexafrica.com',
  notifications: process.env.NEXT_PUBLIC_NOTIFICATIONS_UI_URL || 'https://notifications.codevertexafrica.com',
  subscriptions: process.env.NEXT_PUBLIC_SUBSCRIPTIONS_UI_URL || 'https://pricing.codevertexafrica.com',
  auth: AUTH_UI_URL,
};

export function Header({ title, onMenu, menuControls }: { title?: string; onMenu: () => void; menuControls?: string }) {
  const slug = useSlug();
  const me = useAuthStore((s) => s.me);
  const logout = useAuthStore((s) => s.logout);
  const startSSO = useAuthStore((s) => s.startSSO);
  const session = useAuthStore((s) => s.session);
  const { resolvedTheme, setTheme } = useTheme();
  const [accountOpen, setAccountOpen] = useState(false);
  const services = useVisibleServices({
    orgSlug: slug,
    urls: SERVICE_URLS,
    canManageLinks: hasPermission(me, 'tenant.admin') || hasPermission(me, 'settings.manage'),
    // Plan service tags from the access token (not product codes). A service outside the plan stays
    // visible as "Not in your plan" with a link to the plans page, so tenants discover the suite.
    activeServiceTags: serviceTagsFromAccessToken(session?.accessToken),
    upgradeUrl: SERVICE_URLS.subscriptions ? `${SERVICE_URLS.subscriptions}/${slug}` : null,
  });
  const name = me?.user?.name || me?.email || 'Account';

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b bg-card px-3 pt-safe sm:h-16 sm:px-5">
      <IconButton label="Open menu" side="bottom" size="icon-lg" className="lg:hidden" onClick={onMenu} aria-controls={menuControls}>
        <Menu />
      </IconButton>
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {title && <span className="truncate font-display text-base font-semibold lg:hidden">{title}</span>}
        {/* Platform owner: tenant first, then that tenant's properties (treasury's tenant and outlet filters). */}
        <div className="hidden min-w-0 items-center gap-2 lg:flex"><TenantSwitcher /><PropertySwitcher /></div>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <div className="flex items-center gap-1 lg:hidden"><TenantSwitcher /><PropertySwitcher /></div>
        <IconButton
          label={resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          side="bottom"
          size="icon-lg"
          onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          className="hidden sm:inline-flex"
        >
          {resolvedTheme === 'dark' ? <Sun /> : <Moon />}
        </IconButton>
        <AppSwitcherTrigger services={services} />
        <WithTooltip label="Account" side="bottom">
          <button type="button" onClick={() => setAccountOpen(true)} className="ml-1 rounded-full" aria-label="Account">
            <Avatar className="h-9 w-9">
              <AvatarFallback className="bg-primary text-xs font-semibold text-primary-foreground">{initials(name)}</AvatarFallback>
            </Avatar>
          </button>
        </WithTooltip>
      </div>
      <AccountPanel
        open={accountOpen}
        onClose={() => setAccountOpen(false)}
        user={{ name, email: me?.email ?? '' }}
        onSignOut={() => void logout(slug)}
        links={[{ label: 'Profile and security', href: `${AUTH_UI_URL}/dashboard/profile` }]}
        // Listed only when two or more of the person's organisations use Maskani and they own or
        // administer them; switching signs in again for that organisation.
        orgSwitcher={{
          authApiBase: SSO_URL,
          getAccessToken: () => useAuthStore.getState().session?.accessToken,
          service: 'maskani',
          currentSlug: slug,
          userKey: me?.email ?? null,
          onSwitch: (next: string) => void startSSO(next, `/${next}`),
        }}
      />
    </header>
  );
}
