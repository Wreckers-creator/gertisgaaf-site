'use client'

import { useState, useSyncExternalStore } from 'react'
import Image from 'next/image'
import { ArrowLeft, Check, Cloud, Coins, Flame, Gem, KeyRound, Lock, Play, Radio, ShieldAlert, Volume2, VolumeX, Zap } from 'lucide-react'
import { useGameFullscreen } from '@/components/community/game-frame'
import { Button } from '@/components/ui/button'
import { EVENTS, type HeistEventId, LOCATIONS, type LocationDef, formatMoney, locationById, nextLocation, outfitById } from '@/lib/heist/data'
import { type RunMods, type VaultHeistId, vaultHeistById, vaultLocation } from '@/lib/heist/meta'
import {
  MISSIONS,
  type Profile,
  type RunStats,
  type RunSummary,
  buyOutfit,
  claimLogin,
  convertFragments,
  doPrestige,
  finishRun,
  hireOrUpgrade,
  isUnlocked,
  levelInfo,
  loadProfile,
  missionsDone,
  runMods,
  saveProfile,
  spendVaultKeys,
  todayKey,
  toggleTeam,
} from '@/lib/heist/progress'
import { CrewPanel, VaultPanel } from './heist-meta-panels'
import { setMuted } from '@/lib/heist/sfx'
import { cn } from '@/lib/utils'
import { HeistPlay } from './heist-play'
import { BookPanel, GoalsPanel, LooksPanel } from './heist-panels'
import { HeistResults } from './heist-results'

type Run = { loc: LocationDef; eventId: HeistEventId; jackpot: boolean; vault?: VaultHeistId; mods?: RunMods }
type Tab = 'heists' | 'vault' | 'crew' | 'goals' | 'looks' | 'book'

const TABS: { id: Tab; label: string }[] = [
  { id: 'heists', label: 'Overvallen' },
  { id: 'vault', label: 'Kluis' },
  { id: 'crew', label: 'Crew' },
  { id: 'goals', label: 'Doelen' },
  { id: 'looks', label: 'Outfits' },
  { id: 'book', label: 'Boek' },
]

const EVENT_IDS: HeistEventId[] = ['blackout', 'double', 'goldrush', 'fog']

function rollRun(loc: LocationDef): Run {
  const eventId = Math.random() < 0.4 ? EVENT_IDS[Math.floor(Math.random() * EVENT_IDS.length)] : 'none'
  return { loc, eventId, jackpot: Math.random() < 0.2 }
}

const subscribe = () => () => {}
const useMounted = () => useSyncExternalStore(subscribe, () => true, () => false)

export function HeistGame() {
  const mounted = useMounted()
  const [state, setState] = useState<{ profile: Profile; recovered: boolean } | null>(null)
  const [tab, setTab] = useState<Tab>('heists')
  const [briefing, setBriefing] = useState<Run | null>(null)
  const [playing, setPlaying] = useState<Run | null>(null)
  const [summary, setSummary] = useState<RunSummary | null>(null)
  const frame = useGameFullscreen()

  if (mounted && !state) {
    const loaded = loadProfile()
    setMuted(loaded.profile.muted)
    setState(loaded)
  }

  if (!state) {
    return <div className="min-h-96 animate-pulse rounded-3xl border border-border bg-card" aria-label="Spel laden" />
  }

  const { profile } = state
  const lvl = levelInfo(profile.xp)

  function update(p: Profile) {
    setState((s) => (s ? { ...s, profile: p } : s))
    saveProfile(p)
  }

  function toggleMute() {
    const next = { ...profile, muted: !profile.muted }
    setMuted(next.muted)
    update(next)
  }

  function finish(stats: RunStats) {
    const { profile: p, summary: sum } = finishRun(profile, stats, { vault: playing?.vault })
    update(p)
    setSummary(sum)
    setPlaying(null)
  }

  function start(run: Run, from: Profile = profile) {
    frame?.enterForPlay()
    setSummary(null)
    setBriefing(null)
    setPlaying({ ...run, mods: runMods(from, run.vault) })
  }

  function startVault(id: VaultHeistId) {
    const v = vaultHeistById(id)
    const next = v && spendVaultKeys(profile, id)
    if (!v || !next) return
    update(next)
    start({ loc: vaultLocation(v), eventId: 'none', jackpot: false, vault: id }, next)
  }

  const loginReady = profile.login.last !== todayKey()

  return (
    <div className="flex flex-col gap-4">
      {playing && (
        <HeistPlay
          loc={playing.loc}
          outfit={outfitById(profile.outfit)}
          eventId={playing.eventId}
          jackpot={playing.jackpot}
          mods={playing.mods}
          muted={profile.muted}
          onToggleMute={toggleMute}
          onEnd={finish}
          onQuit={() => setPlaying(null)}
        />
      )}

      <section aria-labelledby="heist-title" className="overflow-hidden rounded-3xl border border-border bg-card">
        <div className="relative aspect-[16/9]">
          <Image src="/images/heist/cover.webp" alt="" fill priority sizes="(max-width: 768px) 100vw, 640px" className="object-cover object-[50%_40%]" />
          <div className="absolute inset-0 bg-gradient-to-t from-card via-card/40 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 flex flex-col gap-1 p-4">
            <span className="w-fit rounded-full bg-gold px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-background">Nieuw</span>
            <h2 id="heist-title" className="text-balance font-display text-4xl uppercase leading-none">
              Gaafstad: The Heist
            </h2>
            <p className="text-sm font-bold uppercase tracking-wider text-primary">Steal big. Escape fast.</p>
          </div>
        </div>

        <div className="flex flex-col gap-4 p-4">
          <div className="flex items-center gap-3">
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="font-bold">
                  Level {lvl.level}
                  {profile.prestige > 0 && <span className="text-gold"> · Prestige {profile.prestige}</span>}
                </span>
                <span className="text-xs tabular-nums text-muted-foreground">{lvl.max ? 'Max' : `${lvl.into} / ${lvl.need} XP`}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-label="XP naar volgend level" aria-valuemin={0} aria-valuemax={lvl.need} aria-valuenow={lvl.into}>
                <div className="h-full rounded-full bg-primary" style={{ width: `${(lvl.into / lvl.need) * 100}%` }} />
              </div>
            </div>
            <span className="flex items-center gap-1 rounded-full bg-secondary px-3 py-2 text-sm font-bold tabular-nums text-gold">
              <Coins className="size-4" aria-hidden />
              <span className="sr-only">Munten:</span>
              {profile.coins.toLocaleString('nl-NL')}
            </span>
            {profile.streak > 0 && (
              <span className="flex items-center gap-1 rounded-full bg-secondary px-3 py-2 text-sm font-bold tabular-nums text-destructive" title="Keer op rij ontsnapt">
                <Flame className="size-4" aria-hidden />
                <span className="sr-only">Op rij ontsnapt:</span>
                {profile.streak}
              </span>
            )}
            <button
              type="button"
              onClick={toggleMute}
              aria-label={profile.muted ? 'Geluid aanzetten' : 'Geluid uitzetten'}
              className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground"
            >
              {profile.muted ? <VolumeX className="size-5" aria-hidden /> : <Volume2 className="size-5" aria-hidden />}
            </button>
          </div>

          {state.recovered && (
            <p className="rounded-2xl bg-destructive/15 px-4 py-3 text-pretty text-sm leading-relaxed text-destructive">
              Je opgeslagen voortgang was beschadigd. We zijn opnieuw begonnen en hebben een reservekopie bewaard.
            </p>
          )}

          {summary ? (
            <HeistResults
              summary={summary}
              next={(() => {
                const n = nextLocation(summary.stats.locationId)
                return n && isUnlocked(profile, lvl.level, n) ? n : null
              })()}
              onNext={(l) => start(rollRun(l))}
              onAgain={() => {
                setBriefing(rollRun(locationById(summary.stats.locationId)))
                setSummary(null)
              }}
              onMenu={() => setSummary(null)}
            />
          ) : briefing ? (
            <Briefing run={briefing} profile={profile} onStart={() => start(briefing)} onBack={() => setBriefing(null)} />
          ) : (
            <>
              <div role="tablist" aria-label="Menu" className="grid grid-cols-3 gap-1 rounded-2xl bg-secondary p-1">
                {TABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={tab === t.id}
                    onClick={() => setTab(t.id)}
                    className={cn(
                      'relative min-h-11 rounded-xl px-1 text-xs font-bold uppercase tracking-wider transition-colors',
                      tab === t.id ? 'bg-primary text-primary-foreground' : 'text-muted-foreground',
                    )}
                  >
                    {t.label}
                    {t.id === 'vault' && loginReady && (
                      <span className="absolute right-2 top-2 size-2 rounded-full bg-gold">
                        <span className="sr-only">(dagbeloning klaar)</span>
                      </span>
                    )}
                  </button>
                ))}
              </div>
              <div role="tabpanel" aria-label={TABS.find((t) => t.id === tab)?.label}>
                {tab === 'heists' && <LocationList profile={profile} level={lvl.level} onPick={(l) => setBriefing(rollRun(l))} />}
                {tab === 'vault' && (
                  <VaultPanel
                    profile={profile}
                    level={lvl.level}
                    onClaim={() => {
                      const r = claimLogin(profile)
                      if (r) update(r.profile)
                    }}
                    onConvert={(t) => {
                      const next = convertFragments(profile, t)
                      if (next) update(next)
                    }}
                    onStartVault={startVault}
                    onPrestige={() => {
                      const next = doPrestige(profile)
                      if (next) update(next)
                    }}
                  />
                )}
                {tab === 'crew' && (
                  <CrewPanel
                    profile={profile}
                    level={lvl.level}
                    onHire={(id) => {
                      const next = hireOrUpgrade(profile, id)
                      if (next) update(next)
                    }}
                    onToggle={(id) => {
                      const next = toggleTeam(profile, id)
                      if (next) update(next)
                    }}
                  />
                )}
                {tab === 'goals' && <GoalsPanel profile={profile} />}
                {tab === 'looks' && (
                  <LooksPanel
                    profile={profile}
                    onBuy={(id) => {
                      const next = buyOutfit(profile, id)
                      if (next) update(next)
                    }}
                    onWear={(id) => update({ ...profile, outfit: id })}
                  />
                )}
                {tab === 'book' && <BookPanel profile={profile} />}
              </div>
            </>
          )}

          <p className="text-pretty text-center text-xs leading-relaxed text-muted-foreground">Je voortgang wordt alleen op dit apparaat bewaard. Er is geen online ranglijst.</p>
        </div>
      </section>
    </div>
  )
}

function Stars({ n }: { n: number }) {
  return (
    <span className="flex gap-1" aria-label={`Moeilijkheid ${n} van 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={cn('size-2 rounded-full', i <= n ? 'bg-destructive' : 'bg-muted')} aria-hidden />
      ))}
    </span>
  )
}

function LocationList({ profile, level, onPick }: { profile: Profile; level: number; onPick: (l: LocationDef) => void }) {
  return (
    <ul className="flex flex-col gap-2">
      {LOCATIONS.map((l, i) => {
        const locked = !isUnlocked(profile, level, l)
        const rec = profile.records[l.id]
        return (
          <li key={l.id}>
            <button
              type="button"
              disabled={locked}
              onClick={() => onPick(l)}
              className="flex min-h-20 w-full items-center gap-3 rounded-2xl border border-border bg-secondary p-3 text-left transition-colors enabled:hover:border-primary disabled:opacity-60"
            >
              <span className="flex size-12 shrink-0 items-center justify-center rounded-xl font-display text-2xl" style={{ background: l.palette.wall, color: l.palette.accent }}>
                {locked ? <Lock className="size-5" aria-hidden /> : <span aria-hidden>{i + 1}</span>}
                <span className="sr-only">{`Level ${i + 1}`}</span>
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-display text-xl uppercase leading-none">{l.name}</span>
                  <Stars n={l.difficulty} />
                  {l.extreme && <span className="rounded-full bg-destructive/15 px-2 py-0.5 text-xs font-bold uppercase text-destructive">Extreem</span>}
                </span>
                <span className="text-pretty text-xs leading-relaxed text-muted-foreground">
                  {locked
                    ? `Haal eerst ${formatMoney(LOCATIONS[i - 1].goal)} bij ${LOCATIONS[i - 1].name}`
                    : rec.best >= l.goal
                      ? `Doel gehaald · record ${rec.score.toLocaleString('nl-NL')} · rang ${rec.rank}`
                      : `Doel: ${formatMoney(l.goal)}${rec.best ? ` · beste ${formatMoney(rec.best)}` : ''}`}
                </span>
                {!locked && <span className="text-xs font-bold text-primary">{`Opdrachten ${missionsDone(profile, l.id)}/3`}</span>}
              </span>
              {!locked && <Play className="size-5 shrink-0 text-primary" aria-hidden />}
            </button>
          </li>
        )
      })}
    </ul>
  )
}

const STEPS = [
  { Icon: Gem, text: 'Loop naar buit en pak het. Hoe meer buit, hoe hoger je hebzucht.' },
  { Icon: KeyRound, text: 'Kraak kluizen: druk als de wijzer in het groene stuk staat.' },
  { Icon: ShieldAlert, text: 'Blijf uit de lichtbundels van bewakers en camera’s.' },
  { Icon: Play, text: 'Ga op tijd naar de rode vluchtauto. Alleen dan is je buit veilig.' },
]

const GADGET_HELP = [
  { Icon: Cloud, name: 'Rook', text: 'onzichtbaar' },
  { Icon: Radio, name: 'EMP', text: 'camera’s uit' },
  { Icon: Zap, name: 'Turbo', text: 'supersnel' },
  { Icon: Volume2, name: 'Lokaas', text: 'lokt bewakers' },
]

function Briefing({ run, profile, onStart, onBack }: { run: Run; profile: Profile; onStart: () => void; onBack: () => void }) {
  const { loc } = run
  const missions = MISSIONS[loc.id]
  const event = EVENTS[run.eventId]
  return (
    <section aria-labelledby="briefing-title" className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <button type="button" onClick={onBack} aria-label="Terug naar overvallen" className="flex size-11 items-center justify-center rounded-full bg-secondary">
          <ArrowLeft className="size-5" aria-hidden />
        </button>
        <div className="flex flex-col">
          <h3 id="briefing-title" className="font-display text-2xl uppercase leading-none">
            {loc.name}
          </h3>
          <span className="text-xs text-muted-foreground">
            {Math.floor(loc.time / 60)}:{String(loc.time % 60).padStart(2, '0')} minuten · doel {formatMoney(loc.goal)}
          </span>
        </div>
      </div>

      {loc.feature && <p className="rounded-2xl border border-gold/40 px-4 py-3 text-pretty text-sm leading-relaxed text-foreground">{loc.feature}</p>}

      {(run.eventId !== 'none' || run.jackpot) && (
        <div className="flex flex-col gap-2">
          {run.jackpot && <p className="rounded-2xl bg-gold/15 px-4 py-3 text-pretty text-sm font-bold leading-relaxed text-gold">Jackpot-nacht: er ligt ergens dubbele buit met een gouden ster.</p>}
          {run.eventId !== 'none' && (
            <p className="rounded-2xl bg-primary/15 px-4 py-3 text-pretty text-sm leading-relaxed text-primary">
              <span className="font-bold">{event.name}:</span> {event.text}
            </p>
          )}
        </div>
      )}

      <section aria-labelledby="missions-title" className="flex flex-col gap-2 rounded-2xl border border-border p-3">
        <h4 id="missions-title" className="flex items-baseline justify-between font-display text-lg uppercase leading-none">
          Opdrachten
          <span className="font-sans text-xs font-bold normal-case text-muted-foreground">{`${missionsDone(profile, loc.id)} van 3`}</span>
        </h4>
        <ul className="flex flex-col gap-2">
          {missions.map((m) => {
            const done = !!profile.missions[m.id]
            return (
              <li key={m.id} className="flex min-h-11 items-center gap-3">
                <span
                  className={cn(
                    'flex size-7 shrink-0 items-center justify-center rounded-full border-2',
                    done ? 'border-online bg-online text-background' : 'border-border text-transparent',
                  )}
                >
                  <Check className="size-4" aria-hidden />
                </span>
                <span className={cn('flex-1 text-pretty text-sm leading-snug', done && 'text-muted-foreground line-through')}>
                  {m.text}
                  <span className="sr-only">{done ? ' (gehaald)' : ' (nog niet gehaald)'}</span>
                </span>
                <span className="flex shrink-0 items-center gap-1 text-sm font-bold tabular-nums text-gold">
                  <Coins className="size-4" aria-hidden />
                  {m.reward}
                </span>
              </li>
            )
          })}
        </ul>
        <p className="text-xs text-muted-foreground">Alleen als je ontsnapt met buit.</p>
      </section>

      <ol className="flex flex-col gap-2">
        {STEPS.map(({ Icon, text }, i) => (
          <li key={i} className="flex items-center gap-3 rounded-xl bg-secondary p-2 pr-3">
            <span className="relative flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
              <Icon className="size-5" aria-hidden />
              <span aria-hidden className="absolute -left-1 -top-1 flex size-5 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                {i + 1}
              </span>
            </span>
            <span className="text-pretty text-sm leading-snug">{text}</span>
          </li>
        ))}
      </ol>

      <ul className="grid grid-cols-4 gap-2 text-center" aria-label="Gadgets">
        {GADGET_HELP.map(({ Icon, name, text }) => (
          <li key={name} className="flex flex-col items-center gap-1 rounded-xl bg-secondary p-2">
            <Icon className="size-5 text-primary" aria-hidden />
            <span className="text-xs font-bold">{name}</span>
            <span className="text-[11px] leading-tight text-muted-foreground">{text}</span>
          </li>
        ))}
      </ul>

      <p className="hidden text-center text-xs text-muted-foreground [@media(pointer:fine)]:block">WASD of pijltjes lopen · Shift rennen · E pakken · 1-4 gadgets · Esc pauze</p>
      <p className="text-center text-xs text-muted-foreground [@media(pointer:fine)]:hidden">Links sturen (ver duwen is rennen) · rechts pakken en gadgets</p>

      <Button type="button" onClick={onStart} className="min-h-14 gap-2 rounded-full text-lg font-bold">
        <Play className="size-5" aria-hidden />
        Start de overval
      </Button>
    </section>
  )
}
