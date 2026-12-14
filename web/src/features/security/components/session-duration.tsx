import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '@/lib/api'

const endpoint = '/api/user/session-duration'

export function SessionDuration() {
  const { t } = useTranslation()
  const [hours, setHours] = useState<number>()
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    let mounted = true
    api.get(endpoint).then(({ data }) => {
      if (mounted && data.success) setHours(data.data)
    }).catch(() => {})
    return () => { mounted = false }
  }, [])

  async function save(value: number) {
    setSaving(true)
    try {
      const { data } = await api.put(endpoint, { hours: value })
      if (data.success) setHours(data.data)
    } catch {
      // The shared API client displays the error.
    } finally {
      setSaving(false)
    }
  }

  return (
    <label className='flex items-center justify-between gap-3 py-3'>
      <span>{t('Web session duration (applies on next login)')}</span>
      <select className='bg-background rounded-md border px-2 py-1 text-sm' disabled={hours === undefined || saving}
        value={hours ?? ''} onChange={event => void save(Number(event.target.value))}>
        <option disabled value=''>—</option>
        {[1, 2, 4, 8, 12].map(value => <option key={value} value={value}>{t('{{count}} hours', { count: value })}</option>)}
      </select>
    </label>
  )
}
