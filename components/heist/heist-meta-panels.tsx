'use client'

import { useState } from 'react'
import { Check, Coins, Crown, Gift, KeyRound, Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  CREW,
  DROP_TABLE,
  KEY_INFO,
  KEY_TIERS,
  type KeyTier,
  LOGIN_TRACK,
  MAX_LEVEL,
  MAX_PRESTIGE,
  VAULT_HEISTS,
  type VaultHeistId,
  canAfford,
  costLabel,
  prestigeBonus,
  teamSlots,
} from '@/lib/heist/meta'
import { type Profile, canPrestige, todayKey } from '@/lib/heist/progress'
import { cn } from '@/lib/utils'

function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('flex flex-col gap-3 rounded-2xl border border-border bg-background/40 p-4', className)}>{children}</div>
}

function Heading({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <h3 className="font-display text-xl uppercase leading-none">{children}</h3>
      {aside && <span className="text-xs font-bold tabular-nums text-muted-foreground">{aside}</span>}
    </div>
  )
}

export function VaultPanel({
  profile,
  level,
  onClaim,
  onConvert,
  onStartVault,
  onPrestige,
}: {
  profile: Profile
  level: number
  onClaim: () => void
  onConvert: (tier: KeyTier) => void
  onStartVault: (id: VaultHeistId) => void
  onPrestige: () => void
}) {
  const [confirmPrestige, setConfirmPrestige] = useState(false)
  const claimable = profile.login.last !== todayKey()
  const nextIdx = profile.login.day % LOGIN_TRACK.length

  return (
    <div className="flex flex-col gap-3">
      <Card className={claimable ? 'border-gold/60' : undefined}>
        <Heading aside={`Dag ${nextIdx + 1} van ${LOGIN_TRACK.length}`}>Dagbeloning</Heading>
        <ol className="grid grid-cols-7 gap-1" aria-label="Beloningen per dag">
          {LOGIN_TRACK.map((r, i) => {
            const done = i < nextIdx || (!claimable && i === nextIdx - 1)
            return (
              <li
                key={i}
                title={r.text}
                className={cn(
                  'flex h-9 items-center justify-center rounded-lg text-xs font-bold tabular-nums',
                  i < nextIdx ? 'bg-primary/20 text-primary' : i === nextIdx && claimable ? 'bg-gold text-background' : 'bg-secondary text-muted-foreground',
                )}
              >
                {done ? <Check className="size-4" aria-label={`Dag ${i + 1} opgehaald`} /> : i + 1}
              </li>
            )
          })}
        </ol>
        {claimable ? (
          <Button onClick={onClaim} className="min-h-11 bg-gold text-background hover:bg-gold/90">
            <Gift className="size-4" aria-hidden />
            Ophalen: {LOGIN_TRACK[nextIdx].text}
          </Button>
        ) : (
          <p className="text-sm leading-relaxed text-muted-foreground">Opgehaald. Morgen: {LOGIN_TRACK[nextIdx].text}</p>
        )}
      </Card>

      <Card>
        <Heading>Sleutels</Heading>
        <ul className="flex flex-col gap-3">
          {KEY_TIERS.map((t) => {
            const info = KEY_INFO[t]
            const have = profile.frags[t]
            return (
              <li key={t} className="flex items-center gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-secondary" style={{ color: info.color }}>
                  <KeyRound className="size-5" aria-hidden />
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="truncate font-bold">{info.name}</span>
                    <span className="shrink-0 font-bold tabular-nums">x{profile.keys[t]}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-label={`${info.name}: delen`} aria-valuemin={0} aria-valuemax={info.frags} aria-valuenow={Math.min(have, info.frags)}>
                    <div className="h-full rounded-full" style={{ width: `${Math.min(1, have / info.frags) * 100}%`, background: info.color }} />
                  </div>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {have} / {info.frags} delen
                  </span>
                </div>
                <Button size="sm" variant="secondary" className="min-h-11 shrink-0" disabled={have < info.frags} onClick={() => onConvert(t)}>
                  Maak
                </Button>
              </li>
            )
          })}
        </ul>
        <details className="text-sm">
          <summary className="min-h-11 cursor-pointer py-2 font-bold text-primary">Hoe krijg ik delen?</summary>
          <ul className="flex flex-col gap-1 leading-relaxed text-muted-foreground">
            {DROP_TABLE.map((d) => (
              <li key={d.tier}>{d.text}</li>
            ))}
            <li>Dagdoelen geven 2 bronzen delen, weekdoelen 2 zilveren.</li>
          </ul>
        </details>
      </Card>

      <Card>
        <Heading>Geheime kluizen</Heading>
        <ul className="flex flex-col gap-2">
          {VAULT_HEISTS.map((v) => {
            const locked = level < v.minLevel
            const afford = canAfford(profile.keys, v.cost)
            return (
              <li key={v.id} className="flex items-center gap-3 rounded-xl bg-secondary/60 p-3">
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="font-bold">{v.name}</span>
                  <span className="text-xs leading-relaxed text-muted-foreground">{locked ? `Vanaf level ${v.minLevel}` : `${v.text} Kost ${costLabel(v.cost)}.`}</span>
                </div>
                {locked ? (
                  <Lock className="size-5 shrink-0 text-muted-foreground" aria-label="Op slot" />
                ) : (
                  <Button size="sm" className="min-h-11 shrink-0" disabled={!afford} onClick={() => onStartVault(v.id)}>
                    Kraak
                  </Button>
                )}
              </li>
            )
          })}
        </ul>
      </Card>

      {level >= MAX_LEVEL && (
        <Card className="border-gold/60">
          <Heading aside={`${profile.prestige} / ${MAX_PRESTIGE}`}>Prestige</Heading>
          <p className="text-pretty text-sm leading-relaxed text-muted-foreground">
            Begin opnieuw bij level 1 en houd al je spullen. Je krijgt voor altijd +5% munten en XP (nu +{Math.round((prestigeBonus(profile.prestige) - 1) * 100)}%).
          </p>
          {canPrestige(profile) ? (
            confirmPrestige ? (
              <div className="flex gap-2">
                <Button variant="secondary" className="min-h-11 flex-1" onClick={() => setConfirmPrestige(false)}>
                  Toch niet
                </Button>
                <Button
                  className="min-h-11 flex-1 bg-gold text-background hover:bg-gold/90"
                  onClick={() => {
                    setConfirmPrestige(false)
                    onPrestige()
                  }}
                >
                  Ja, prestige
                </Button>
              </div>
            ) : (
              <Button className="min-h-11 bg-gold text-background hover:bg-gold/90" onClick={() => setConfirmPrestige(true)}>
                <Crown className="size-4" aria-hidden />
                Prestige {profile.prestige + 1}
              </Button>
            )
          ) : (
            <p className="text-sm font-bold text-gold">Maximale prestige bereikt.</p>
          )}
        </Card>
      )}
    </div>
  )
}

export function CrewPanel({
  profile,
  level,
  onHire,
  onToggle,
}: {
  profile: Profile
  level: number
  onHire: (id: string) => void
  onToggle: (id: string) => void
}) {
  const slots = teamSlots(level)
  return (
    <div className="flex flex-col gap-3">
      <p className="text-pretty text-sm leading-relaxed text-muted-foreground">
        Kies wie er meegaat. Team: {profile.team.length} van {slots} {slots < 3 && `(meer plek op level ${slots === 1 ? 8 : 18})`}
      </p>
      <ul className="flex flex-col gap-2">
        {CREW.map((c) => {
          const lvl = profile.crew[c.id] ?? 0
          const locked = level < c.unlock
          const inTeam = profile.team.includes(c.id)
          const cost = lvl < 3 ? c.costs[lvl] : 0
          return (
            <li key={c.id} className={cn('flex flex-col gap-3 rounded-2xl border bg-background/40 p-3', inTeam ? 'border-primary' : 'border-border')}>
              <div className="flex items-center gap-3">
                <span
                  className={cn('flex size-11 shrink-0 items-center justify-center rounded-full text-sm font-bold text-background', locked && 'opacity-40')}
                  style={{ background: c.color }}
                  aria-hidden
                >
                  {c.initials}
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="font-bold">
                    {c.name} <span className="font-normal text-muted-foreground">· {c.role}</span>
                  </span>
                  <span className="text-xs leading-relaxed text-muted-foreground">
                    {locked ? `Vanaf level ${c.unlock}` : `${c.effect(Math.max(1, lvl))}${lvl ? ` · niveau ${lvl}` : ''}`}
                  </span>
                </div>
              </div>
              {!locked && (
                <div className="flex gap-2">
                  {lvl > 0 && (
                    <Button
                      size="sm"
                      variant={inTeam ? 'default' : 'secondary'}
                      className="min-h-11 flex-1"
                      aria-pressed={inTeam}
                      disabled={!inTeam && profile.team.length >= slots}
                      onClick={() => onToggle(c.id)}
                    >
                      {inTeam ? 'In je team' : 'Neem mee'}
                    </Button>
                  )}
                  {lvl < 3 && (
                    <Button size="sm" variant="secondary" className="min-h-11 flex-1" disabled={profile.coins < cost} onClick={() => onHire(c.id)}>
                      {lvl === 0 ? 'Huur' : `Naar niveau ${lvl + 1}`}
                      <span className="flex items-center gap-1 text-gold">
                        <Coins className="size-3.5" aria-hidden />
                        {cost.toLocaleString('nl-NL')}
                      </span>
                    </Button>
                  )}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
