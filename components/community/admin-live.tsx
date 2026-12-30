'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { MANUAL_PLATFORMS, type LiveStatus, type ManualPlatform } from '@/lib/live-shared'
import { BrandIcon, SOCIALS } from './socials'
import { fetcher, postJson } from './use-community'

type AdminLiveData = LiveStatus & {
  notify?: {
    sms: number
    email: number
    config: { sms: boolean; email: boolean }
    lastRun: { platforms: string; sms_sent: number; email_sent: number; failed: number } | null
  }
}

export function AdminLive() {
  const { data, mutate } = useSWR<AdminLiveData>('/api/admin/live', fetcher, { refreshInterval: 10_000 })
  const [busy, setBusy] = useState<ManualPlatform | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function toggle(platform: ManualPlatform, live: boolean) {
    setBusy(platform)
    setError(null)
    try {
      const status = (await postJson('/api/admin/live', { platform, live })) as LiveStatus
      mutate((prev) => (prev ? { ...prev, ...status } : prev), { revalidate: true })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Er ging iets mis')
    } finally {
      setBusy(null)
    }
  }

  return (
    <section aria-labelledby="admin-live-title" className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:p-6">
      <div className="flex flex-col gap-1">
        <h2 id="admin-live-title" className="font-display text-3xl uppercase leading-none tracking-wide">
          Live status
        </h2>
        <p className="text-pretty text-sm leading-relaxed text-muted-foreground">
          Twitch, YouTube en TikTok gaan automatisch. Zet Instagram zelf aan als je daar live gaat. Ziet de site TikTok
          niet? Zet hem dan zelf aan. Na 12 uur gaat een handmatige schakelaar vanzelf weer uit.
        </p>
      </div>

      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {SOCIALS.map((s) => {
          const entry = data?.platforms.find((p) => p.platform === s.id)
          const live = entry?.live ?? false
          const hasSwitch = (MANUAL_PLATFORMS as readonly string[]).includes(s.id)
          const manualOn = entry?.manualOn ?? false
          const autoLive = live && !manualOn
          const subtitle = !hasSwitch
            ? 'Automatisch'
            : entry?.source === 'auto'
              ? autoLive
                ? 'Automatisch live gezien'
                : 'Automatisch, of zet zelf aan'
              : 'Handmatig'
          return (
            <li key={s.id} className="flex items-center gap-3 rounded-xl border border-border bg-background p-3">
              <BrandIcon id={s.id} className="size-6" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-bold">{s.label}</span>
                <span className="text-xs text-muted-foreground">{subtitle}</span>
              </span>
              {hasSwitch && !autoLive ? (
                <button
                  type="button"
                  role="switch"
                  aria-checked={manualOn}
                  aria-label={`${s.label} live`}
                  disabled={busy === s.id || !data}
                  onClick={() => toggle(s.id as ManualPlatform, !manualOn)}
                  className={`min-h-11 min-w-24 rounded-lg px-3 text-sm font-bold uppercase tracking-wider transition-colors disabled:opacity-60 ${
                    manualOn ? 'bg-online text-online-foreground' : 'border border-destructive/60 text-destructive hover:border-destructive'
                  }`}
                >
                  {manualOn ? 'Live' : 'Offline'}
                </button>
              ) : (
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
                    live ? 'bg-online text-online-foreground' : data ? 'border border-destructive/60 text-destructive' : 'border border-border text-muted-foreground'
                  }`}
                >
                  {data ? (live ? 'Live' : 'Offline') : '...'}
                </span>
              )}
            </li>
          )
        })}
      </ul>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {data?.notify && (
        <div className="flex flex-col gap-2 rounded-xl border border-border bg-background p-3 text-sm">
          <p className="font-bold">Live-meldingen</p>
          <p className="leading-relaxed text-muted-foreground">
            {`${data.notify.sms} sms-abonnees · ${data.notify.email} e-mailabonnees`}
          </p>
          {!data.notify.config.sms && (
            <p className="leading-relaxed text-muted-foreground">
              SMS staat nog uit: voeg CHEAPCONNECT_API_KEY en CHEAPCONNECT_SENDER toe bij Vars.
            </p>
          )}
          {data.notify.lastRun && (
            <p className="leading-relaxed text-muted-foreground">
              {`Laatste melding (${data.notify.lastRun.platforms}): ${data.notify.lastRun.sms_sent} sms, ${data.notify.lastRun.email_sent} mail${data.notify.lastRun.failed ? `, ${data.notify.lastRun.failed} mislukt` : ''}`}
            </p>
          )}
        </div>
      )}
    </section>
  )
}
