import { useEffect, useState } from 'react'
import { useWebSocket } from '../../hooks/useWebSocket'
import { HealthSlots } from '../shared/HealthSlots'
import { AccessibilityMenu } from '../shared/AccessibilityMenu'

interface Announcement {
  label: string
  text: string
  ts: number
}

export function DisplayScreen() {
  const params = new URLSearchParams(window.location.search)
  const slug = params.get('slug')
  const [campaignId, setCampaignId] = useState<string | undefined>(
    params.get('campaignId') ?? localStorage.getItem('hud:active_campaign_id') ?? undefined,
  )
  const [announcement, setAnnouncement] = useState<Announcement | null>(null)

  useEffect(() => {
    if (!slug) return
    fetch(`/api/campaigns/by-slug/${slug}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.id) setCampaignId(data.id)
      })
      .catch(() => {})
  }, [slug])

  useEffect(() => {
    if (!announcement) return
    const timer = setTimeout(() => setAnnouncement(null), 20000)
    return () => clearTimeout(timer)
  }, [announcement])

  const { state, connected } = useWebSocket({
    role: 'display',
    campaignId,
    onAnnouncement: (label, text) => setAnnouncement({ label, text, ts: Date.now() }),
  })

  if (!state) {
    return (
      <div className="h-screen bg-black flex flex-col items-center justify-center font-hud text-hud-muted">
        <div className="text-xs tracking-widest mb-2">BORANT CORPORATION — DISPLAY FEED</div>
        <div className="animate-pulse">{connected ? 'AWAITING CAMPAIGN SIGNAL...' : 'CONNECTING TO STREAM...'}</div>
      </div>
    )
  }

  const crawlers = state.crawlers.filter((crawler) => crawler.isActive !== false)
  const mobs = state.floor.activeMobs
  const current = (state.floor.encounter ?? {}) as { sectionName?: string; kind?: string; theme?: string }
  const rolls = [...state.rolls].reverse().slice(0, 3)
  const log = state.gmLog.slice(0, 6)

  return (
    <div className="min-h-screen bg-black text-hud-text font-sans p-5 flex flex-col gap-4">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-hud-border pb-3">
        <div>
          <div className="font-hud text-sm text-hud-muted tracking-[0.3em]">BORANT CORPORATION — LIVE CRAWL</div>
          <div className="font-hud text-4xl xl:text-5xl text-hud-accent tracking-widest">{state.campaign?.name ?? 'THE HUD'}</div>
          <div className="font-hud text-base text-hud-muted tracking-widest mt-1">
            FLOOR {state.floor.floorNumber} — {(current.sectionName ?? state.floor.neighbourhoodName).toUpperCase()}
            {current.kind ? ` · ${current.kind.toUpperCase()}` : ''}
          </div>
        </div>
        <div className="text-right font-hud">
          <div className={`text-base tracking-widest ${state.floor.sessionActive ? 'text-green-400' : 'text-red-400'}`}>
            {state.floor.sessionActive ? '● SESSION ACTIVE' : '○ SESSION STOPPED'}
          </div>
          <div className="text-sm text-hud-muted mt-1">
            DAY {state.floor.dungeonDay} · HOUR {String(state.floor.dungeonHour).padStart(2, '0')} · TARGET {state.floor.roomTarget}
          </div>
          <div className="text-sm text-hud-muted">
            {crawlers.length} CRAWLERS · {mobs.length} MOBS
          </div>
        </div>
      </header>

      {announcement && (
        <div className="border border-hud-accent bg-hud-accent/10 px-4 py-3">
          <div className="font-hud text-xs text-hud-accent tracking-[0.25em] uppercase">{announcement.label}</div>
          <div className="font-hud text-xl text-hud-text mt-1">{announcement.text}</div>
        </div>
      )}

      <main className="flex-1 grid grid-cols-1 xl:grid-cols-[2fr_1fr] gap-4">
        <section className="flex flex-col gap-3">
          <div className="font-hud text-sm text-hud-muted tracking-[0.25em]">CRAWLERS</div>
          {crawlers.length === 0 ? (
            <div className="border border-dashed border-hud-border p-8 text-center font-hud text-hud-muted text-sm">
              NO CRAWLERS REGISTERED
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-3">
              {crawlers.map((crawler) => {
                const remaining = crawler.health.filter((slot) => !slot.marked).length
                return (
                  <div key={crawler.id} className={`border bg-hud-panel p-3 flex flex-col gap-2 ${crawler.isAlive ? 'border-hud-border' : 'border-red-900'}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-hud text-2xl text-hud-accent tracking-widest uppercase truncate">{crawler.crawlerName}</div>
                        <div className="font-hud text-sm text-hud-muted truncate">
                          LVL {crawler.level} {crawler.className || 'CRAWLER'} · {crawler.race || 'UNKNOWN'}
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <div className="font-hud text-sm text-yellow-400">★ {crawler.popularity}</div>
                        {!crawler.isAlive && <div className="font-hud text-sm text-red-500">☠ DEAD</div>}
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between font-hud text-sm text-hud-muted mb-1">
                        <span>HEALTH BAR</span>
                        <span>{remaining}/{crawler.health.length}</span>
                      </div>
                      <HealthSlots health={crawler.health} showValues />
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {crawler.conditions.length === 0 && <span className="font-hud text-xs text-hud-muted italic">No conditions</span>}
                      {crawler.conditions.map((condition) => (
                        <span
                          key={condition.id}
                          className={`font-hud text-xs border px-1.5 py-0.5 ${
                            condition.kind === 'buff' ? 'border-green-800 text-green-400' : 'border-red-900 text-red-400'
                          }`}
                        >
                          {condition.name}
                        </span>
                      ))}
                    </div>

                    <div className="grid grid-cols-3 gap-1 font-hud text-sm text-hud-muted">
                      <span>DR {crawler.dr}</span>
                      <span>MOVE {crawler.move}</span>
                      <span>MANA {crawler.currentMana}/{crawler.maxMana}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>

        <section className="flex flex-col gap-3">
          <div className="font-hud text-sm text-hud-muted tracking-[0.25em]">ACTIVE MOBS</div>
          {mobs.length === 0 ? (
            <div className="border border-dashed border-hud-border p-6 text-center font-hud text-sm text-hud-muted">
              No mobs active.
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {mobs.map((mob) => {
                const slots = Array.from({ length: Math.max(1, mob.healthSlots) }, (_, index) => ({
                  value: Math.max(1, mob.healthSlotValue),
                  marked: index < Math.max(0, mob.markedSlots),
                }))
                const remaining = slots.filter((slot) => !slot.marked).length
                return (
                  <div key={mob.id} className="border border-hud-border bg-hud-panel p-3 flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-hud text-lg text-hud-text truncate">{mob.name}</div>
                        <div className="font-hud text-xs text-hud-muted">{mob.kind} · {mob.type} · LVL {mob.level}</div>
                      </div>
                      <div className="font-hud text-sm text-hud-muted flex-shrink-0">DR {mob.dr}</div>
                    </div>
                    <HealthSlots health={slots} compact />
                    <div className="flex justify-between font-hud text-xs text-hud-muted">
                      <span>{remaining}/{mob.healthSlots} HB</span>
                      <span>EVADE {mob.evade}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-hud-border pt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="border border-hud-border bg-hud-panel p-3">
          <div className="font-hud text-sm text-hud-muted tracking-widest mb-1">LATEST CHECKS</div>
          {rolls.length === 0 ? (
            <div className="font-hud text-sm text-hud-muted italic">No checks yet.</div>
          ) : (
            <div className="flex flex-col gap-1">
              {rolls.map((roll) => (
                <div key={roll.id} className="font-hud text-sm text-hud-text">
                  {roll.actor} — {roll.label}: <span className="text-hud-accent">{roll.total}</span> vs {roll.difficulty} · {roll.degree}
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="border border-hud-border bg-hud-panel p-3">
          <div className="font-hud text-sm text-hud-muted tracking-widest mb-1">SYSTEM LOG</div>
          <div className="font-mono text-sm text-hud-muted flex flex-col gap-0.5 max-h-24 overflow-hidden">
            {log.length === 0 ? (
              <div className="font-hud text-xs italic">No events yet.</div>
            ) : (
              log.map((entry, index) => <div key={index} className="truncate">{entry}</div>)
            )}
          </div>
        </div>
      </footer>
      <AccessibilityMenu floating />
    </div>
  )
}
