'use client'

import { useId, useRef, useState } from 'react'
import useSWR, { mutate } from 'swr'
import { Bell, BellRing, Check, Mail, MessageSquare, ShieldCheck, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { fetcher } from './use-community'

type Channel = 'sms' | 'email'
type Step = 'contact' | 'code' | 'done'

async function post(body: Record<string, string>) {
  const res = await fetch('/api/community/notify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const json = (await res.json().catch(() => ({}))) as { error?: string; status?: string; masked?: string }
  if (!res.ok) throw new Error(json.error ?? 'Er ging iets mis.')
  return json
}

import { BELL_REASONS } from '@/lib/bell'

const isComposing = (e: React.KeyboardEvent) => e.nativeEvent.isComposing || e.keyCode === 229

export function NotifyBell({
  variant = 'button',
  label,
}: {
  variant?: 'icon' | 'button' | 'link'
  label?: string
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const { data: config } = useSWR<{ sms: boolean; email: boolean; on?: boolean }>('/api/community/notify', fetcher, {
    revalidateOnFocus: false,
  })
  const isOn = Boolean(config?.on)

  const [channel, setChannel] = useState<Channel>('sms')
  const [step, setStep] = useState<Step>('contact')
  const [turningOff, setTurningOff] = useState(false)
  const [contact, setContact] = useState('')
  const [code, setCode] = useState('')
  const [masked, setMasked] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const available = config?.[channel] ?? false
  const noneAvailable = config ? !config.sms && !config.email : false

  function open() {
    if (config && !config.sms && config.email) setChannel('email')
    dialogRef.current?.showModal()
  }

  function close() {
    dialogRef.current?.close()
    if (step === 'done') {
      setStep('contact')
      setContact('')
      setCode('')
      setTurningOff(false)
    }
    setError('')
  }

  function toggleTurningOff() {
    setTurningOff((v) => !v)
    setStep('contact')
    setCode('')
    setError('')
  }

  function pickChannel(c: Channel) {
    setChannel(c)
    setStep('contact')
    setContact('')
    setCode('')
    setError('')
  }

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault()
    setBusy(true)
    setError('')
    try {
      const res = await post({ action: 'start', channel, contact })
      setMasked(res.masked ?? '')
      setStep(res.status === 'already' ? 'done' : 'code')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Er ging iets mis.')
    } finally {
      setBusy(false)
    }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const res = await post({ action: turningOff ? 'off' : 'verify', channel, contact, code })
      setMasked(res.masked ?? masked)
      setStep('done')
      mutate((key) => typeof key === 'string' && (key.startsWith('/api/game') || key === '/api/community/notify'))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Er ging iets mis.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      {isOn && variant !== 'icon' ? (
        <button
          type="button"
          onClick={open}
          className="flex min-h-11 items-center gap-2 self-start rounded-full bg-primary/15 px-4 text-sm font-bold text-primary"
        >
          <Check className="size-4" aria-hidden />
          Je melding staat aan
        </button>
      ) : variant === 'link' ? (
        <button
          type="button"
          onClick={open}
          className="flex min-h-11 items-center gap-2 rounded-full border border-primary/60 bg-primary/10 px-4 font-bold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
        >
          <BellRing className="size-4" aria-hidden />
          {label ?? 'Zet het belletje aan'}
        </button>
      ) : variant === 'icon' ? (
        <button
          type="button"
          onClick={open}
          aria-label={isOn ? 'Je melding staat aan' : 'Meldingen aanzetten als de stream begint'}
          className={`flex size-11 shrink-0 items-center justify-center rounded-full border border-primary/60 backdrop-blur transition-colors hover:bg-primary hover:text-primary-foreground ${
            isOn ? 'bg-primary text-primary-foreground' : 'bg-background/70 text-primary'
          }`}
        >
          <BellRing className="size-5" aria-hidden />
        </button>
      ) : (
        <Button
          type="button"
          onClick={open}
          className="min-h-12 w-full gap-2 rounded-xl text-base font-bold sm:w-auto sm:px-6"
        >
          <BellRing className="size-5" aria-hidden />
          {label ?? 'Stuur me een melding als we live gaan'}
        </Button>
      )}

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onClick={(e) => e.target === dialogRef.current && close()}
        onClose={() => setError('')}
        className="m-0 mt-auto w-full max-w-none rounded-t-3xl border border-border bg-card p-0 text-card-foreground backdrop:bg-background/80 backdrop:backdrop-blur-sm sm:m-auto sm:max-w-md sm:rounded-3xl"
      >
        <div className="flex flex-col gap-5 p-5 pb-8 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <Bell className="size-5" aria-hidden />
              </span>
              <h2 id={titleId} className="font-display text-2xl uppercase leading-none tracking-wide">
                {turningOff ? 'Meldingen uitzetten' : 'Live-melding'}
              </h2>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="Sluiten"
              className="-mr-2 -mt-1 flex size-11 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>

          {isOn && step === 'contact' && !turningOff ? (
            <div className="flex flex-col items-center gap-3 py-4 text-center">
              <span className="flex size-14 items-center justify-center rounded-full bg-primary/15 text-primary">
                <Check className="size-7" aria-hidden />
              </span>
              <p className="text-lg font-bold">Je melding staat al aan</p>
              <p className="text-pretty leading-relaxed text-muted-foreground">
                Dit apparaat is onthouden. Je hoeft niets meer in te vullen en kunt gewoon meespelen.
              </p>
              <Button type="button" onClick={close} className="mt-2 min-h-12 w-full text-base font-bold">
                Top, sluiten
              </Button>
              <button
                type="button"
                onClick={toggleTurningOff}
                className="min-h-11 px-2 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                Meldingen uitzetten?
              </button>
            </div>
          ) : step === 'done' && turningOff ? (
            <div className="flex flex-col items-center gap-3 py-4 text-center">
              <span className="flex size-14 items-center justify-center rounded-full bg-muted text-foreground">
                <Check className="size-7" aria-hidden />
              </span>
              <p className="text-lg font-bold">Je meldingen staan uit</p>
              <p className="text-pretty leading-relaxed text-muted-foreground">
                Je krijgt geen berichten meer van ons. Je kunt het belletje altijd weer aanzetten.
              </p>
              <Button type="button" onClick={close} variant="outline" className="mt-2 min-h-12 w-full text-base">
                Sluiten
              </Button>
            </div>
          ) : step === 'done' ? (
            <div className="flex flex-col items-center gap-3 py-4 text-center">
              <span className="flex size-14 items-center justify-center rounded-full bg-primary/15 text-primary">
                <Check className="size-7" aria-hidden />
              </span>
              <p className="text-lg font-bold">Je melding staat aan!</p>
              <p className="flex items-center gap-2 rounded-full bg-primary/15 px-3 py-1.5 text-sm font-bold text-primary">
                <BellRing className="size-4 shrink-0" aria-hidden />
                Je kunt nu de minigames spelen
              </p>
              <p className="text-pretty leading-relaxed text-muted-foreground">
                {`Zodra we live gaan krijg je een melding op ${masked}. Maximaal één per dag. Uitzetten kan altijd via het belletje op de site.`}
              </p>
              <Button type="button" onClick={close} variant="outline" className="mt-2 min-h-12 w-full text-base">
                Top, sluiten
              </Button>
            </div>
          ) : (
            <>
              <p className="text-pretty leading-relaxed text-muted-foreground">
                {turningOff
                  ? 'Vul je nummer of e-mailadres in. Je krijgt een code, en daarna staan je meldingen uit.'
                  : 'Krijg een bericht zodra de stream begint, op Twitch, YouTube, TikTok of Instagram.'}
              </p>
              {step === 'contact' && !turningOff && (
                <ul className="flex flex-col gap-2 rounded-xl bg-background p-3 text-sm">
                  {BELL_REASONS.map((reason) => (
                    <li key={reason} className="flex items-start gap-2 text-pretty leading-relaxed">
                      <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                      {reason}
                    </li>
                  ))}
                </ul>
              )}

              <div role="radiogroup" aria-label="Kies hoe je de melding wilt krijgen" className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'sms', label: 'SMS', icon: MessageSquare },
                    { id: 'email', label: 'E-mail', icon: Mail },
                  ] as const
                ).map((opt) => {
                  const selected = channel === opt.id
                  const off = config ? !config[opt.id] : false
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => pickChannel(opt.id)}
                      className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl border px-3 py-2 font-bold transition-colors ${
                        selected
                          ? 'border-primary bg-primary/10 text-foreground'
                          : 'border-border bg-background text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <opt.icon className="size-5" aria-hidden />
                        {opt.label}
                      </span>
                      {off && <span className="text-xs font-medium text-muted-foreground">Binnenkort</span>}
                    </button>
                  )
                })}
              </div>

              {step === 'contact' ? (
                <form onSubmit={sendCode} className="flex flex-col gap-3">
                  <label htmlFor="notify-contact" className="text-sm font-bold">
                    {channel === 'sms' ? 'Je mobiele nummer' : 'Je e-mailadres'}
                  </label>
                  <Input
                    id="notify-contact"
                    type={channel === 'sms' ? 'tel' : 'email'}
                    inputMode={channel === 'sms' ? 'tel' : 'email'}
                    autoComplete={channel === 'sms' ? 'tel' : 'email'}
                    placeholder={channel === 'sms' ? '06 12345678' : 'jij@voorbeeld.nl'}
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && isComposing(e) && e.preventDefault()}
                    required
                    maxLength={254}
                    disabled={!available}
                    className="h-12 rounded-xl text-base"
                  />
                  {channel === 'sms' && (
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      Alleen Nederlandse en Belgische nummers. Je krijgt eerst een code ter bevestiging.
                    </p>
                  )}
                  <p className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
                    <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                    {`Je ${channel === 'sms' ? 'nummer' : 'e-mailadres'} blijft privé. Niemand op de site kan het zien en we gebruiken het alleen om te laten weten dat we live zijn.`}
                  </p>
                  {!available && config && (
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {noneAvailable
                        ? 'Meldingen worden nog ingesteld. Kom snel terug!'
                        : `${channel === 'sms' ? 'SMS' : 'E-mail'} komt binnenkort. Kies voor nu de andere optie.`}
                    </p>
                  )}
                  {error && (
                    <p role="alert" className="text-sm font-medium text-destructive">
                      {error}
                    </p>
                  )}
                  <Button
                    type="submit"
                    disabled={busy || !available || contact.trim().length < 3}
                    className="min-h-12 text-base font-bold"
                  >
                    {busy ? 'Versturen...' : 'Stuur me een code'}
                  </Button>
                  <button
                    type="button"
                    onClick={toggleTurningOff}
                    className="min-h-11 self-center px-2 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                  >
                    {turningOff ? 'Toch aanzetten' : 'Meldingen uitzetten?'}
                  </button>
                </form>
              ) : (
                <form onSubmit={verify} className="flex flex-col gap-3">
                  <label htmlFor="notify-code" className="text-sm font-bold">
                    {`Code gestuurd naar ${masked}`}
                  </label>
                  <Input
                    id="notify-code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="\d{6}"
                    maxLength={6}
                    placeholder="123456"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                    onKeyDown={(e) => e.key === 'Enter' && isComposing(e) && e.preventDefault()}
                    required
                    autoFocus
                    className="h-14 rounded-xl text-center font-mono text-2xl tracking-[0.5em]"
                  />
                  {error && (
                    <p role="alert" className="text-sm font-medium text-destructive">
                      {error}
                    </p>
                  )}
                  <Button type="submit" disabled={busy || code.length !== 6} className="min-h-12 text-base font-bold">
                    {busy ? 'Controleren...' : turningOff ? 'Meldingen uitzetten' : 'Bevestigen'}
                  </Button>
                  <div className="flex justify-between gap-2 text-sm">
                    <button
                      type="button"
                      onClick={() => setStep('contact')}
                      className="min-h-11 px-1 text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                    >
                      Ander {channel === 'sms' ? 'nummer' : 'adres'}
                    </button>
                    <button
                      type="button"
                      onClick={() => sendCode()}
                      disabled={busy}
                      className="min-h-11 px-1 text-primary underline-offset-4 hover:underline disabled:opacity-50"
                    >
                      Nieuwe code
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </div>
      </dialog>
    </>
  )
}
