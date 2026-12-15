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
import { browserDeviceHeaders } from '@/lib/browser-device'
import axios, { type AxiosRequestConfig } from 'axios'
import { t } from 'i18next'

import {
  applyAuthRotation,
  clearAuthentication,
  getFreshAuthHeaders,
  refreshAuthentication,
} from '@/lib/auth-session'
import { handleServerError } from '@/lib/handle-server-error'
import {
  getServerErrorMessage,
  safeServerErrorMessage,
} from '@/lib/server-error-message'
import { useAuthStore } from '@/stores/auth-store'

declare module 'axios' {
  export interface AxiosRequestConfig {
    skipBusinessError?: boolean
    skipErrorHandler?: boolean
    disableDuplicate?: boolean
    skipAuthRefresh?: boolean
    authRetry?: boolean
    requestSID?: string
    acceptAuthRotation?: boolean
    singleUseAuthorization?: boolean
  }
}

export type ApiRequestConfig = AxiosRequestConfig

export const api = axios.create({
  baseURL: '',
  withCredentials: true,
  headers: {
    // no-store forbids storage; no-cache also revalidates any older cached response.
    'Cache-Control': 'no-cache, no-store',
  },
})

const inFlightGet = new Map<string, Promise<unknown>>()
const originalGet = api.get.bind(api)

api.get = ((url: string, config: ApiRequestConfig = {}) => {
  if (config.disableDuplicate) return originalGet(url, config)

  const params = config.params ? JSON.stringify(config.params) : '{}'
  const sessionSID = useAuthStore.getState().auth.session?.sid || 'anonymous'
  const key = `${sessionSID}:${url}?${params}`
  const existingRequest = inFlightGet.get(key)
  if (existingRequest) return existingRequest

  const request = originalGet(url, config).finally(() => {
    inFlightGet.delete(key)
  })
  inFlightGet.set(key, request)
  return request
}) as typeof api.get

function redirectToSignIn(): void {
  if (
    typeof window !== 'undefined' &&
    window.location.pathname !== '/sign-in'
  ) {
    window.location.replace('/sign-in')
  }
}

api.interceptors.response.use(
  (response) => {
    if (response.config.acceptAuthRotation && response.data?.success === true) {
      applyAuthRotation(response.data.data)
    }

    return response
  },
  async (error) => {
    const config = error?.config as ApiRequestConfig | undefined
    const skipErrorHandler = config?.skipErrorHandler
    const status = error?.response?.status

    const code = error?.response?.data?.code
    const auth = useAuthStore.getState().auth
    if (
      status === 401 &&
      config?.requestSID &&
      config.requestSID === auth.session?.sid
    ) {
      const expired = code === 'AUTH_TOKEN_EXPIRED'
      const revoked =
        code === 'AUTH_SESSION_REVOKED' ||
        code === 'AUTH_USER_DISABLED' ||
        code === 'AUTH_USER_INVALID'
      let signedOut = revoked
      if (revoked) {
        clearAuthentication(false)
      } else if (expired && !config.skipAuthRefresh && !config.authRetry) {
        config.authRetry = true
        // A parallel request may have already refreshed this session.
        if (
          auth.accessToken &&
          config.headers?.Authorization !== `Bearer ${auth.accessToken}`
        ) {
          return api.request(config)
        }
        const outcome = await refreshAuthentication()
        if (
          outcome.kind === 'authenticated' &&
          outcome.bundle.session.sid === config.requestSID
        ) {
          return api.request(config)
        }
        signedOut = outcome.kind === 'anonymous' || outcome.kind === 'out_of_sync'
      }
      if (signedOut) {
        if (!skipErrorHandler) {
          handleServerError({
            message: t('Session expired!'),
            [safeServerErrorMessage]: true,
            cause: error,
          })
        }
        redirectToSignIn()
      }
    }
    if (axios.isAxiosError(error)) error.message = getServerErrorMessage(error)
    throw error
  }
)

api.interceptors.request.use(async (config) => {
  const sid = useAuthStore.getState().auth.session?.sid
  if (config.authRetry && config.requestSID !== sid) {
    throw new axios.CanceledError('Session changed')
  }
  config.requestSID = sid
  const proof = await browserDeviceHeaders(config.method ?? 'get', api.getUri(config))
  for (const [name, value] of Object.entries(proof)) {
    config.headers.set(name, value)
  }
  if (config.singleUseAuthorization || config.headers.has('X-Security-Proof')) {
    // Refresh before spending a proof/flow, never by replaying its request.
    config.skipAuthRefresh = true
    try {
      const headers = await getFreshAuthHeaders()
      if (sid !== useAuthStore.getState().auth.session?.sid) {
        throw new axios.CanceledError('Session changed')
      }
      for (const [name, value] of Object.entries(headers)) {
        config.headers.set(name, value)
      }
    } catch (error) {
      throw axios.AxiosError.from(error, undefined, config)
    }
    return config
  }
  if (sid !== useAuthStore.getState().auth.session?.sid) {
    throw new axios.CanceledError('Session changed')
  }
  const accessToken = useAuthStore.getState().auth.accessToken
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }
  return config
})
