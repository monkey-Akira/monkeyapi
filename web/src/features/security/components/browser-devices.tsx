import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '@/lib/api'
import { clearAuthentication } from '@/lib/auth-session'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { encryptPassword } from '@/features/auth/lib/password-encryption'
import { toast } from 'sonner'

type Device = { id: string; name: string; ip: string; created_at: number }
type DeviceSettings = {
  encrypted: boolean
  enabled: boolean
  required: boolean
  require_code: boolean
  current_device_id: string
  email: string
  email_verified: boolean
  devices: Device[]
}
type Response<T> = { success: boolean; data: T }
const endpoint = '/api/user/browser-devices'

export function BrowserDevices() {
  const { t } = useTranslation()
  const [settings, setSettings] = useState<DeviceSettings>()
  const [changing, setChanging] = useState(false)
  const [busy, setBusy] = useState(false)
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [emailOpen, setEmailOpen] = useState(false)
  const [emailCode, setEmailCode] = useState('')

  async function verifyEmail() {
    setBusy(true)
    try {
      const { data } = await api.post('/api/user/browser-email', { code: emailCode.trim() })
      if (!data.success) return
      if (!emailOpen) {
        setEmailOpen(true)
        toast.success(t('Verification code sent'))
      } else {
        setEmailCode('')
        setEmailOpen(false)
        await load()
      }
    } finally {
      setBusy(false)
    }
  }
  const [remove, setRemove] = useState<Device>()

  const load = useCallback(async () => {
    try {
      const { data } = await api.get<Response<DeviceSettings>>(endpoint)
      if (data.success) setSettings(data.data)
    } catch {
      // The API client displays the error.
    }
  }, [])
  useEffect(() => { void load() }, [load])

  function closeForm() {
    setChanging(false)
    setPassword('')
    setCode('')
  }

  async function changeBinding() {
    if (!settings) return
    setBusy(true)
    try {
      const { data } = await api.put<Response<{ signed_out: boolean }>>(endpoint, {
        enabled: !settings.enabled,
        ...(settings.encrypted ? await encryptPassword(password) : { password }),
        code,
      }, { singleUseAuthorization: true })
      if (data.success) {
        closeForm()
        if (data.data?.signed_out) {
          clearAuthentication()
          window.location.assign('/sign-in')
        } else {
          await load()
        }
      }
    } catch {
      // The API client displays the error.
    } finally {
      setBusy(false)
    }
  }

  async function removeDevice() {
    if (!remove) return
    setBusy(true)
    try {
      const { data } = await api.delete<Response<{ signed_out: boolean }>>(`${endpoint}/${remove.id}`)
      if (data.success) {
        setRemove(undefined)
        if (data.data.signed_out) {
          clearAuthentication()
          window.location.assign('/sign-in')
        } else {
          await load()
        }
      }
    } catch {
      // The API client displays the error.
    } finally {
      setBusy(false)
    }
  }

  if (!settings) return null
  return (
    <section className='space-y-3 border-t py-4' aria-label={t('Device binding')}>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <div>
          <h3 className='text-sm font-medium'>{t('Device binding')}</h3>
          <p className='text-muted-foreground text-xs'>
            {settings.required ? t('Required for administrators') : settings.enabled ? t('Enabled') : t('Disabled')}
          </p>
        </div>
        {!settings.required && !changing && (
          <Button type='button' variant='outline' onClick={() => setChanging(true)}>
            {settings.enabled ? t('Disable device binding') : t('Enable device binding')}
          </Button>
        )}
      </div>
      {changing && (
        <form className='grid max-w-sm gap-2' onSubmit={(event) => { event.preventDefault(); void changeBinding() }}>
          <label className='grid gap-1 text-sm'>
            {t('Password')}
            <Input type='password' autoComplete='current-password' required value={password} onChange={(event) => setPassword(event.target.value)} />
          </label>
          {settings.require_code && (
            <label className='grid gap-1 text-sm'>
              {t('Verification code or backup code')}
              <Input autoComplete='one-time-code' required value={code} onChange={(event) => setCode(event.target.value)} />
            </label>
          )}
          <div className='flex gap-2'>
            <Button type='submit' disabled={busy}>{t('Confirm')}</Button>
            <Button type='button' variant='outline' disabled={busy} onClick={closeForm}>{t('Cancel')}</Button>
          </div>
        </form>
      )}
      {!settings.email_verified && (
        <div className='flex flex-wrap items-center gap-2 text-sm'>
          <span>{t('Verify your email to receive login security alerts.')}</span>
          {settings.email && (
            <>
              {emailOpen && (
                <Input className='max-w-40' aria-label={t('Verification code')}
                  value={emailCode} onChange={event => setEmailCode(event.target.value)} />
              )}
              <Button type='button' size='sm' variant='outline'
                disabled={busy || (emailOpen && !emailCode.trim())}
                onClick={() => void verifyEmail()}>
                {emailOpen ? t('Confirm') : t('Verify email')}
              </Button>
            </>
          )}
        </div>
      )}
      {settings.devices.length > 0 && (
        <ul className='divide-y rounded-md border'>
          {settings.devices.map((device) => (
            <li key={device.id} className='flex items-center justify-between gap-3 p-3'>
              <div className='min-w-0'>
                <p className='break-words text-sm'>{device.name || t('Unknown device')}</p>
                <p className='text-muted-foreground text-xs'>
                  {device.ip} · {new Date(device.created_at * 1000).toLocaleString()}
                  {device.id === settings.current_device_id && ` · ${t('Current browser')}`}
                </p>
              </div>
              <Button type='button' size='sm' variant='outline' onClick={() => setRemove(device)}>{t('Unbind')}</Button>
            </li>
          ))}
        </ul>
      )}
      {remove && (
        <div className='flex flex-wrap items-center gap-2 text-sm'>
          <span>{remove.id === settings.current_device_id ? t('Unbinding this browser will sign you out.') : t('Unbind this device?')}</span>
          <Button type='button' variant='destructive' disabled={busy} onClick={() => void removeDevice()}>{t('Unbind')}</Button>
          <Button type='button' variant='outline' disabled={busy} onClick={() => setRemove(undefined)}>{t('Cancel')}</Button>
        </div>
      )}

    </section>
  )
}
