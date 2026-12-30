/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import { CommandMenu } from '@/components/command-menu'
import { AnimatedOutlet } from '@/components/page-transition'
import { SkipToMain } from '@/components/skip-to-main'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { LayoutProvider } from '@/context/layout-provider'
import { SearchProvider } from '@/context/search-provider'
import { useEffect } from 'react'
import { api } from '@/lib/api'
import { getCookie } from '@/lib/cookies'
import { formatQuotaWithCurrency, getCurrencyDisplay, getCurrencyLabel } from '@/lib/currency'
import { parseQuotaFromDollars, quotaUnitsToDollars } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth-store'

import { AppHeader } from './app-header'
import { AppSidebar } from './app-sidebar'

const lotteryMoney = {
  parse: parseQuotaFromDollars,
  display: quotaUnitsToDollars,
  label: getCurrencyLabel,
  config: getCurrencyDisplay,
  format: (quota: number) =>
    formatQuotaWithCurrency(quota, {
      abbreviate: false,
      digitsLarge: 2,
      digitsSmall: 6,
    }),
}

declare global {
  interface Window {
    mountMonkeyLottery?: (
      apiClient: typeof api,
      uid: number,
      isRoot: boolean,
      updateQuota: (quota: number) => void,
      money: typeof lotteryMoney
    ) => () => void
  }
}

type AuthenticatedLayoutProps = {
  children?: React.ReactNode
}

export function AuthenticatedLayout(props: AuthenticatedLayoutProps) {
  const uid = useAuthStore((s) => s.auth.user?.id)
  const role = useAuthStore((s) => s.auth.user?.role)
  useEffect(() => {
    if (!uid) return
    let dispose: (() => void) | undefined
    const script = document.createElement('script')
    script.src = '/api/lottery/widget?v=2'
    script.onload = () => {
      dispose = window.mountMonkeyLottery?.(
        api,
        uid,
        role === 100,
        (quota) => {
          const auth = useAuthStore.getState().auth
          if (auth.user?.id === uid) auth.setUser({ ...auth.user, quota })
        },
        lotteryMoney
      )
    }
    document.body.append(script)
    return () => {
      script.onload = null
      script.remove()
      dispose?.()
    }
  }, [uid, role])

  const defaultOpen = getCookie('sidebar_state') !== 'false'
  const signedIn = useAuthStore((s) => !!s.auth.user)
  // Unmount pages on sign-out, otherwise their queries refetch and toast "Session expired!" / "invalid access token"
  if (!signedIn) return null

  return (
    <LayoutProvider>
      <SearchProvider>
        <SidebarProvider defaultOpen={defaultOpen} className='flex-col'>
          <SkipToMain />
          <AppHeader />
          <div className='flex min-h-0 w-full flex-1'>
            <AppSidebar />
            <SidebarInset
              id='content'
              className={cn(
                '@container/content',
                'h-[calc(100svh-var(--app-header-height,0px))]',
                'min-h-0 overflow-hidden',
                'peer-data-[variant=inset]:h-[calc(100svh-var(--app-header-height,0px)-(var(--spacing)*4))]'
              )}
            >
              {props.children ?? <AnimatedOutlet />}
            </SidebarInset>
          </div>
        </SidebarProvider>
        <CommandMenu />
      </SearchProvider>
    </LayoutProvider>
  )
}
